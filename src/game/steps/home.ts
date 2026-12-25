// Комната: метки ведут к работе, коту, письмам, полке и реке.
import * as THREE from 'three';
import { ANCHORS } from '../../core/layout';
import { btn, el, paras } from '../../ui/dom';
import { skyStill } from '../../ui/sky';
import { starIcon } from '../../ui/kit';
import { ORDERS } from '../orders';
import { STARS } from '../presets';
import { isOpen } from '../unlock';
import { TRAYS } from '../schema';
import type { Game, Step, StepId } from '../state';
const V = (a: readonly number[], dy = 0) => new THREE.Vector3(a[0], a[1] + dy, a[2]);
export function homeStep(g: Game): Step {
  const { ctx, ui } = g;
  /** Куда ведёт работа сейчас. */
  const next = (): StepId | 'letters' | 'river' => {
    const d = g.save.draft;
    if (d.closed) return 'paste';
    if (d.stars.length) return d.dried ? 'pack' : 'dry';
    if (!g.save.order && !g.save.shells.length && !g.save.done.length) return 'letters';
    if (g.save.shells.some(s => s.order && s.order === g.save.order)) return 'river';
    if (!g.save.order && g.save.shells.length && g.save.done.length === 0) return 'river';
    return g.save.order ? 'roll' : 'letters';
  };
  function letters() {
    const b = el('div', 'letters'),
      open = ORDERS.filter((_, i) => i <= g.save.done.length),
      p = ui.panel({ title: 'Письма с заказами', body: b, wide: true });
    ctx.audio.play('letter');
    for (const o of open) {
      const done = g.save.done.includes(o.id),
        now = g.save.order === o.id,
        d = el('details', done ? 'done' : '') as HTMLDetailsElement,
        s = el('summary');
      s.append(el('b', '', o.title), el('span', '', done ? 'исполнено' : o.from));
      d.append(s, ...paras(o.letter, 'letter'));
      const l = el('ul', 'checks');
      o.checks.forEach(c => l.append(el('li', done ? 'ok' : '', c.text)));
      d.append(l);
      if (!done)
        d.append(
          btn(
            now ? 'Заказ уже взят' : 'Взять заказ',
            () => {
              g.save.order = o.id;
              g.store();
              ctx.audio.play('stamp');
              p.close();
              refresh();
              g.say('order');
            },
            now ? 'btn ghost' : 'btn',
          ),
        );
      d.open = !done;
      b.append(d);
    }
    if (open.length < ORDERS.length) b.append(el('p', 'dim', 'Следующее письмо принесут, когда исполните этот заказ.'));
    b.append(
      btn(
        'Работать без заказа',
        () => {
          g.save.order = null;
          g.store();
          p.close();
          refresh();
        },
        'btn ghost',
      ),
    );
  }
  function shelf() {
    const b = el('div', 'wall');
    const p = ui.panel({ title: 'Готовые шары', body: b, wide: true });
    if (!g.save.shells.length) b.append(el('p', '', 'Полка пока пуста. Здесь помещается семь шаров.'));
    g.save.shells.forEach(s => {
      const f = el('figure');
      f.append(
        skyStill(s, 116),
        el('figcaption', '', s.name),
        btn(
          'Разобрать',
          () => {
            g.save.shells.splice(g.save.shells.indexOf(s), 1);
            g.store();
            ctx.entities.shelf(g.save.shells);
            p.close();
          },
          'btn ghost small',
        ),
      );
      b.append(f);
    });
  }
  function refresh() {
    const n = next(),
      o = ORDERS.find(q => q.id === g.save.order),
      text: Record<string, string> = {
        letters: 'На столике лежит письмо',
        roll: 'Пора накатывать звёзды',
        dry: 'Звёзды ждут солнца',
        pack: 'Звёзды высохли, можно укладывать',
        paste: 'Шар ждёт бумаги',
        river: 'Шар готов, а за окном темнеет',
      };
    ui.where(o ? o.title : 'Мастерская Гэндзо', text[n] ?? '');
  }
  const spots = () => {
    const d = () => g.save.draft,
      from = ['room', 'title', 'shelf', 'desk'] as const,
      add = (id: string, pos: THREE.Vector3, label: string | (() => string), to: string, onUse: () => void, enabled?: () => boolean) =>
        ctx.hotspots.add({ id: 'home:' + id, pos, label, from: [...from], onUse, enabled, marked: () => next() === to });
    add('letters', V(ANCHORS.letters, 0.12), 'Письма', 'letters', letters);
    add(
      'pan',
      V(ANCHORS.pan, 0.25),
      () => (d().stars.length ? 'Накатать ещё' : 'Накатать звёзды'),
      'roll',
      () => g.go('roll'),
      () => !d().closed,
    );
    add(
      'dry',
      V(ANCHORS.drying, 0.12),
      'Сушка',
      'dry',
      () => g.go('dry'),
      () => d().stars.length > 0 && !d().dried && !d().closed,
    );
    add(
      'bench',
      V(ANCHORS.bowl, 0.05),
      () => (d().dried ? 'Уложить шар' : 'Взять готовые звёзды'),
      'pack',
      pack,
      () => !d().closed && (d().dried || !d().stars.length),
    );
    add(
      'paste',
      V(ANCHORS.ball, 0.1),
      'Оклеить',
      'paste',
      () => g.go('paste'),
      () => d().closed,
    );
    add('shelf', V(ANCHORS.shelf, 0.25), () => `Полка: ${g.save.shells.length} из 7`, 'shelf', shelf);
    add(
      'river',
      new THREE.Vector3(2.2, 1.35, -3.2),
      'К реке',
      'river',
      () => g.go('show'),
      () => g.save.shells.length > 0,
    );
    ctx.hotspots.add({
      id: 'home:cat',
      pos: ctx.entities.cat.at().add({ x: 0, y: 0.16, z: 0 }),
      label: 'Кот',
      from: [...from],
      onUse: () => {
        ctx.audio.play('purr', { pos: ctx.entities.cat.at() });
        ctx.entities.cat.pet();
        g.say(Math.floor(performance.now() / 1000) % 3 ? 'cat' : 'idle');
      },
    });
  };
  /** Готовые партии мастера: можно укладывать сразу. */
  function pack() {
    if (g.save.draft.stars.length) return g.go('pack');
    const b = el('div', 'letters'),
      list = el('div', 'stock'),
      chosen = new Set<string>(
        ORDERS.find(o => o.id === g.save.order)
          ?.stars?.filter(id => isOpen(g.save, 'stars', id))
          .slice(0, TRAYS) ??
          STARS.filter(s => isOpen(g.save, 'stars', s.id))
            .slice(0, 3)
            .map(s => s.id),
      ),
      ok = btn('Уложить', () => {
        g.save.draft.stars = STARS.filter(s => chosen.has(s.id)).map(s => structuredClone(s));
        g.save.draft.dried = true;
        g.store();
        p.close();
        g.go('pack');
      });
    const upd = () => {
      for (const q of list.children) q.setAttribute('aria-pressed', String(chosen.has((q as HTMLElement).dataset.id!)));
      ok.disabled = !chosen.size;
      ok.textContent = `Уложить: ${chosen.size} из ${TRAYS}`;
    };
    for (const s of STARS.filter(q => isOpen(g.save, 'stars', q.id))) {
      const c = el('button', 'tray') as HTMLButtonElement;
      c.type = 'button';
      c.dataset.id = s.id;
      c.append(starIcon(s.layers, 36), el('span', '', s.name));
      c.onclick = () => {
        chosen.has(s.id) ? chosen.delete(s.id) : chosen.size < TRAYS && chosen.add(s.id);
        upd();
      };
      list.append(c);
    }
    b.append(el('p', '', 'В коробах мастера лежат сухие звёзды. Возьмите до четырёх партий.'), list, ok);
    const p = ui.panel({ title: 'Готовые звёзды', body: b, wide: true });
    upd();
  }
  return {
    id: 'home',
    pose: 'room',
    enter() {
      const d = g.save.draft;
      ui.dock(null);
      ctx.gesture = null;
      ctx.env.nightTo = d.closed ? 0.46 : d.stars.length ? 0.2 : g.save.shells.length && next() === 'river' ? 0.6 : 0;
      ctx.entities.cat.go(ctx.env.nightTo > 0.5 ? 'window' : 'day');
      ctx.entities.drying(d.dried || d.closed ? [] : d.stars, 0);
      ctx.entities.shelf(g.save.shells);
      ctx.audio.music(ctx.env.nightTo > 0.5 ? 'evening' : 'day');
      spots();
      refresh();
    },
    leave() {
      ctx.hotspots.clear('home:');
    },
  };
}

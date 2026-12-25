// Накатка: круговыми движениями крутим таз, звёзды набирают слой за слоем. layers[0] — внешний слой, он сгорит первым.
import * as THREE from 'three';
import { ANCHORS } from '../../core/layout';
import type { Pointer } from '../../core/types';
import { btn, el } from '../../ui/dom';
import { chips, dot, meter, row, starIcon, starLabel } from '../../ui/kit';
import { COLOR_IDS, COLORS, EFFECT_IDS, EFFECTS, MAX_LAYERS, TRAYS, type ColorId, type EffectId } from '../schema';
import { isOpen, openedBy } from '../unlock';
import type { Game, Step } from '../state';
const LAYER_SEC = 4.6; // ровного вращения на слой
export function rollStep(g: Game): Step {
  const { ctx, ui } = g,
    pan = () => ctx.entities.pan,
    mid = new THREE.Vector3();
  let layers: ColorId[] = [],
    effect: EffectId = 'kiku',
    grow = 1,
    lumpy = 0,
    speed = 0,
    turn = 0,
    last: number | null = null,
    held = false,
    key = false,
    busy = false,
    good = 0,
    total = 0,
    fastSaid = 0,
    ui2: ReturnType<typeof build> | null = null;
  const centre = () => {
    mid.set(...(ANCHORS.pan as unknown as [number, number, number])).project(ctx.camera);
    return { x: ((mid.x + 1) / 2) * innerWidth, y: ((1 - mid.y) / 2) * innerHeight };
  };
  const angle = (p: Pointer) => {
    const c = centre();
    return Math.atan2(p.y - c.y, p.x - c.x);
  };
  const rolling = () => layers.length > 0 && grow < 1 && !busy;
  function build() {
    const box = el('div', 'roll'),
      swatches = el('div', 'swatches'),
      m = meter('speed'),
      star = el('div', 'starbox'),
      txt = el('span', 'stxt'),
      done = btn('Готово', finish),
      top = el('div', 'dtop');
    for (const c of COLOR_IDS) {
      const b = el('button', 'sw') as HTMLButtonElement,
        ok = isOpen(g.save, 'color', c);
      b.type = 'button';
      b.append(dot(c, 30), el('span', '', COLORS[c].name));
      b.disabled = !ok;
      b.classList.toggle('lock', !ok);
      if (!ok) b.title = openedBy('color', c);
      b.dataset.c = c;
      b.onclick = () => pour(c);
      swatches.append(b);
    }
    const eff = chips(
      EFFECT_IDS.map(e => ({
        id: e,
        label: EFFECTS[e].name,
        note: isOpen(g.save, 'effect', e) ? EFFECTS[e].note : openedBy('effect', e),
        locked: !isOpen(g.save, 'effect', e),
      })),
      effect,
      id => {
        effect = id as EffectId;
        ctx.audio.play('click');
        ui.toast(`${EFFECTS[effect].name}: ${EFFECTS[effect].note}`, 2600);
        refresh();
      },
      'scroll',
    );
    top.append(star, txt, done);
    box.append(top, m.el, row('Порошок', swatches), row('Как горит', eff.el));
    return { box, m, star, txt, done, swatches };
  }
  function refresh() {
    if (!ui2) return;
    ui2.star.replaceChildren(starIcon(layers, 44));
    ui2.txt.textContent = !layers.length
      ? 'Выберите порошок для сердцевины: этот цвет вспыхнет последним.'
      : grow < 1
        ? 'Крутите таз ровными кругами'
        : layers.length < MAX_LAYERS
          ? `${starLabel({ layers, effect })}. Можно добавить слой снаружи.`
          : starLabel({ layers, effect });
    ui2.done.disabled = !layers.length || grow < 1 || busy;
    const can = !busy && grow >= 1 && layers.length < MAX_LAYERS;
    for (const b of ui2.swatches.children) (b as HTMLButtonElement).disabled = b.classList.contains('lock') || !can;
    ui2.box.classList.toggle('turning', rolling());
  }
  async function pour(c: ColorId) {
    if (busy || grow < 1 || layers.length >= MAX_LAYERS) return;
    busy = true;
    refresh();
    pan().wet(1);
    ctx.audio.play('brush');
    ctx.audio.play('powder');
    await pan().pour(c);
    layers = [c, ...layers];
    grow = 0;
    busy = false;
    pan().stars(layers, 0, lumpy);
    pan().section(layers, 0);
    if (layers.length === 1) g.say('roll.start', true);
    refresh();
  }
  async function finish() {
    if (busy || !layers.length || grow < 1) return;
    busy = true;
    refresh();
    pan().section(null);
    ctx.audio.play('starsPour');
    const even = Math.max(0.25, Math.min(1, total ? 0.35 + 0.65 * (good / total) - lumpy * 0.35 : 0.7)),
      d = g.save.draft;
    await pan().empty();
    d.stars.push({
      id: `p${Date.now().toString(36)}`,
      name: starLabel({ layers, effect }),
      layers: layers.slice(),
      effect,
      even: +even.toFixed(3),
    });
    d.dried = false;
    g.store();
    g.say(even > 0.8 ? 'roll.done' : 'roll.lumpy');
    busy = false;
    next();
  }
  /** Партия готова: ещё одна или на просушку. */
  function next() {
    const d = g.save.draft,
      b = el('div', 'after'),
      list = el('div', 'trays');
    d.stars.forEach(s => {
      const t = el('div', 'tray');
      t.append(starIcon(s.layers, 34), el('span', '', s.name), el('small', '', `ровность ${Math.round(s.even * 100)} %`));
      list.append(t);
    });
    b.append(list);
    const acts = el('div', 'acts');
    if (d.stars.length < TRAYS) acts.append(btn('Накатать ещё партию', begin, 'btn ghost'));
    acts.append(btn('На просушку', () => g.go('dry')));
    b.append(acts);
    ctx.gesture = null;
    ui2 = null;
    ui.where('Накатка', `Партий на столе: ${d.stars.length} из ${TRAYS}`);
    ui.dock(b);
  }
  function begin() {
    layers = [];
    grow = 1;
    lumpy = 0;
    good = total = speed = 0;
    pan().reset();
    pan().stars([], 0, 0);
    pan().section([], 0);
    ui2 = build();
    ui.where('Накатка', g.help('roll'));
    ui.dock(ui2.box);
    refresh();
    ctx.gesture = {
      down(p) {
        held = true;
        last = angle(p);
      },
      move(p) {
        const a = angle(p);
        if (last !== null) turn += Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last)));
        last = a;
      },
      up() {
        held = false;
        last = null;
      },
      key(code, down) {
        if (code !== 'Space') return false;
        key = down;
        return true;
      },
    };
  }
  return {
    id: 'roll',
    pose: 'pan',
    enter() {
      if (g.save.draft.stars.length >= TRAYS) next();
      else begin();
    },
    leave() {
      ctx.audio.loop('pan', 0);
      ctx.audio.loop('panStars', 0);
      pan().spin(0);
      pan().section(null);
      ui2 = null;
      key = held = false;
      speed = 0;
    },
    update(dt) {
      if (!ui2 && speed < 0.01) return;
      const now = key ? 0.95 : held ? Math.min(3, turn / 6.283 / Math.max(dt, 1e-3)) : 0;
      turn = 0;
      speed += (now - speed) * (1 - Math.exp(-dt * (now > speed ? 5 : 2.2)));
      const k = Math.min(1, speed / 1.8);
      pan().spin(k);
      ctx.audio.loop('pan', k);
      ctx.audio.loop('panStars', layers.length ? k : k * 0.5);
      if (!ui2) return;
      const tone = speed < 0.4 ? 'low' : speed > 1.55 ? 'high' : 'good';
      ui2.m.set(speed / 2.2, tone);
      if (!rolling()) return;
      if (speed > 0.15) {
        total += dt;
        if (tone === 'good') good += dt;
        if (good > 2.5 && layers.length === 1) g.say('roll.good', true);
        lumpy = Math.max(0, Math.min(1, lumpy + (tone === 'high' ? dt * 0.16 : tone === 'good' ? -dt * 0.05 : 0)));
        if (tone === 'high' && (fastSaid += dt) > 1.2) {
          fastSaid = -9;
          g.say('roll.fast');
        }
      }
      grow = Math.min(1, grow + (dt / LAYER_SEC) * (tone === 'good' ? 1 : tone === 'high' ? 0.7 : speed * 0.9));
      pan().stars(layers, grow, lumpy);
      pan().section(layers, grow);
      pan().wet(1 - grow);
      if (grow >= 1) {
        ctx.audio.play('layerDone');
        if (layers.length < MAX_LAYERS) g.say('roll.layer', layers.length > 1);
        refresh();
      }
    },
  };
}

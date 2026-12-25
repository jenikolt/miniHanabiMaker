// Укладка: сечение шара. Касание ставит звезду, протяжка — ряд, симметрия повторяет. Затем заряд, простукивание и крышка.
import { ANCHORS } from '../../core/layout';
import type { Pointer } from '../../core/types';
import { btn, el } from '../../ui/dom';
import { chips, row, starIcon } from '../../ui/kit';
import { skyPreview, skyStill } from '../../ui/sky';
import { PATTERNS } from '../presets';
import { EMPTY, RINGS, slotIndex, slotPos, SLOTS } from '../schema';
import type { Game, Step } from '../state';
import { isOpen } from '../unlock';
type Tool = '1' | '2' | '4' | '8' | 'ring';
const TAPS = 8;
export function packStep(g: Game): Step {
  const { ctx, ui } = g,
    bowl = () => ctx.entities.bowl,
    sky = skyPreview(124);
  let tray = 0,
    tool: Tool = '4',
    erase = false,
    lastSlot = -1,
    undo: number[][] = [],
    phase: 'lay' | 'tap' | 'busy' = 'lay',
    hit = new Set<number>(),
    hintKey = '',
    ref: { next: HTMLButtonElement; undo: HTMLButtonElement; note: HTMLElement; trays: ReturnType<typeof chips> } | null = null,
    alive = false;
  const slots = () => g.save.draft.slots,
    stars = () => g.save.draft.stars;
  /** Гнёзда, которые заполнит одно касание. */
  const spread = (slot: number) => {
    const { ring, i } = slotPos(slot),
      n = RINGS[ring].n;
    if (tool === 'ring') return Array.from({ length: n }, (_, k) => slotIndex(ring, k));
    const m = Math.min(+tool, n);
    return [...new Set(Array.from({ length: m }, (_, k) => slotIndex(ring, i + Math.round((k * n) / m))))];
  };
  const put = (s: number, v: number, instant = false) => {
    if (slots()[s] === v) return false;
    slots()[s] = v;
    bowl().set(s, v === EMPTY ? null : stars()[v], instant);
    return true;
  };
  function changed() {
    sky.set(slots(), stars());
    const n = slots().filter(v => v !== EMPTY).length;
    if (!ref) return;
    ref.next.disabled = n < 12;
    ref.undo.disabled = !undo.length;
    ref.note.textContent = n < SLOTS ? `Уложено ${n} из ${SLOTS}` : 'Шар полон';
  }
  function snapshot() {
    undo.push(slots().slice());
    if (undo.length > 30) undo.shift();
  }
  function apply(next: number[]) {
    let k = 0;
    next.forEach((v, s) => {
      if (put(s, v < stars().length ? v : EMPTY)) k++;
    });
    if (k) ctx.audio.play('starPut', { gain: 0.8 });
    changed();
  }
  const hint = (list: number[]) => {
    const key = list.join();
    if (key === hintKey) return;
    hintKey = key;
    bowl().hint(list);
  };
  function touch(p: Pointer, first: boolean) {
    const q = bowl().pick(p.ray);
    if (!q) return;
    if (q.tray !== undefined && first) {
      if (q.tray < stars().length) pickTray(q.tray);
      return;
    }
    if (q.slot === undefined || q.slot === lastSlot) return;
    if (first) {
      snapshot();
      erase = slots()[q.slot] === tray;
    }
    lastSlot = q.slot;
    let k = 0;
    for (const s of spread(q.slot)) if (put(s, erase ? EMPTY : tray)) k++;
    if (k) ctx.audio.play(erase ? 'starTake' : 'starPut', { rate: 0.96 + (q.slot % 7) * 0.012 });
    const ring = slotPos(q.slot).ring;
    if (
      k &&
      !erase &&
      RINGS.some((r, j) => j === ring && r.n > 1 && Array.from({ length: r.n }, (_, i) => slots()[slotIndex(j, i)]).every(v => v !== EMPTY))
    )
      g.say('pack.ring', true);
    hint(p.dist < 4 ? spread(q.slot) : []);
    changed();
  }
  function pickTray(i: number) {
    tray = i;
    bowl().select(i);
    ref?.trays.set(String(i));
    ctx.audio.play('traySelect');
  }
  function patterns() {
    const b = el('div', 'patterns'),
      p = ui.panel({ title: 'Образцы укладки', body: b, wide: true });
    for (const q of PATTERNS.filter(q => isOpen(g.save, 'pattern', q.id))) {
      const fill = q.fill(stars().length),
        c = el('button', 'pat') as HTMLButtonElement;
      c.type = 'button';
      c.append(skyStill({ slots: fill, stars: stars() }, 96), el('b', '', q.name), el('span', '', q.note));
      c.onclick = () => {
        p.close();
        snapshot();
        apply(fill);
      };
      b.append(c);
    }
  }
  function lay() {
    phase = 'lay';
    hit.clear();
    const box = el('div', 'pack'),
      side = el('div', 'side'),
      note = el('span', 'dim', ''),
      trays = chips(
        stars().map((s, i) => ({ id: String(i), label: '', icon: starIcon(s.layers, 36), note: s.name })),
        String(tray),
        id => pickTray(+id),
        'big',
      ),
      tools = chips(
        [
          { id: '1', label: 'По одной' },
          { id: '2', label: '×2' },
          { id: '4', label: '×4' },
          { id: '8', label: '×8' },
          { id: 'ring', label: 'Весь круг' },
        ],
        tool,
        id => {
          tool = id as Tool;
          ctx.audio.play('click');
        },
        'scroll',
      ),
      acts = el('div', 'acts'),
      un = btn(
        'Отменить',
        () => {
          const u = undo.pop();
          if (u) apply(u);
        },
        'btn ghost',
      ),
      next = btn('Засыпать заряд', charge);
    side.append(sky.el, note);
    acts.append(btn('Образцы', patterns, 'btn ghost'), un, next);
    const main = el('div', 'main');
    main.append(row('Звёзды', trays.el), row('Повтор', tools.el), acts);
    box.append(side, main);
    ref = { next, undo: un, note, trays };
    ui.where('Укладка', g.help('pack'));
    ui.dock(box);
    changed();
    bowl().select(tray);
    ctx.gesture = {
      down(p) {
        lastSlot = -1;
        touch(p, true);
      },
      move(p) {
        if (p.dist > 5) touch(p, false);
      },
      up() {
        lastSlot = -1;
        hint([]);
        g.store();
      },
      hover(p) {
        const q = bowl().pick(p.ray);
        hint(q?.slot !== undefined ? spread(q.slot) : []);
        ctx.renderer.domElement.style.cursor = q ? 'pointer' : '';
      },
    };
  }
  async function charge() {
    if (phase !== 'lay') return;
    phase = 'busy';
    ctx.gesture = null;
    hint([]);
    ref = null;
    ui.dock(null);
    g.say('pack.charge', true);
    ctx.audio.play('charge');
    await bowl().charge(1);
    if (!alive) return;
    tapping();
  }
  function tapping() {
    phase = 'tap';
    hit = new Set();
    g.save.draft.taps = 0;
    const box = el('div', 'taps'),
      note = el('p', '', ''),
      dots = el('div', 'tapdots'),
      close = btn('Накрыть второй половиной', cover);
    for (let i = 0; i < TAPS; i++) dots.append(el('i'));
    const upd = () => {
      note.textContent =
        hit.size < TAPS
          ? 'Простучите чашу по кругу: коснитесь края с каждой стороны, чтобы звёзды сели плотно.'
          : 'Сидят плотно. Можно накрывать.';
      [...dots.children].forEach((d, i) => d.classList.toggle('on', hit.has(i)));
    };
    const knock = (a: number) => {
      const i = ((Math.round((a / 6.2832) * TAPS) % TAPS) + TAPS) % TAPS;
      hit.add(i);
      g.save.draft.taps = hit.size / TAPS;
      bowl().tap(a);
      ctx.audio.play('tap', { rate: 0.94 + hit.size * 0.02 });
      upd();
    };
    upd();
    box.append(note, dots, close);
    ui.where('Простукивание', 'Чем плотнее, тем круглее цветок');
    ui.dock(box);
    g.say('pack.tap', true);
    const [bx, by, bz] = ANCHORS.bowl;
    ctx.gesture = {
      down(p) {
        const { origin: o, direction: d } = p.ray.ray,
          t = (by - o.y) / d.y,
          x = o.x + d.x * t - bx,
          z = o.z + d.z * t - bz,
          r = Math.hypot(x, z);
        if (r > 0.05 && r < 0.34) knock(Math.atan2(x, -z));
      },
      key(code, down) {
        if (code !== 'Space' || !down) return false;
        const i = [...Array(TAPS).keys()].find(q => !hit.has(q));
        knock(((i ?? 0) / TAPS) * 6.2832);
        return true;
      },
    };
  }
  async function cover() {
    if (phase !== 'tap') return;
    phase = 'busy';
    ctx.gesture = null;
    ui.dock(null);
    ctx.audio.play('close');
    g.say('pack.close', true);
    await bowl().close();
    g.save.draft.closed = true;
    g.store();
    if (alive) g.go('paste');
  }
  return {
    id: 'pack',
    pose: 'bench',
    enter() {
      alive = true;
      undo = [];
      hintKey = '';
      tray = Math.min(tray, Math.max(0, stars().length - 1));
      bowl().reset();
      bowl().trays(stars());
      slots().forEach((v, s) => bowl().set(s, v === EMPTY || !stars()[v] ? null : stars()[v], true));
      ctx.env.nightTo = Math.max(ctx.env.nightTo, 0.36);
      lay();
      g.say('pack.start', true);
    },
    leave() {
      alive = false;
      ref = null;
      hint([]);
      ctx.renderer.domElement.style.cursor = '';
    },
    back() {
      if (phase !== 'tap') return phase === 'busy';
      bowl().charge(0);
      lay();
      return true;
    },
    update(dt) {
      if (phase === 'lay' && alive) sky.update(dt);
    },
  };
}

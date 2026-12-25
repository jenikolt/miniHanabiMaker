// Детали нижней панели: ряды кнопок, цвета, разрез звезды.
import { COLORS, EFFECTS, type ColorId, type Star } from '../game/schema';
import { el } from './dom';
export interface Chip {
  id: string;
  label: string;
  /** Узел слева от подписи. */
  icon?: Node;
  note?: string;
  locked?: boolean;
}
/** Ряд с одним выбранным значением. */
export function chips(list: Chip[], now: string | null, on: (id: string) => void, cls = '') {
  const row = el('div', 'chips ' + cls);
  const set = (id: string | null) => {
    for (const b of row.children) {
      const is = (b as HTMLElement).dataset.id === id;
      b.classList.toggle('on', is);
      b.setAttribute('aria-pressed', String(is));
    }
  };
  for (const c of list) {
    const b = el('button', 'chip') as HTMLButtonElement;
    b.type = 'button';
    b.dataset.id = c.id;
    if (c.icon) b.append(c.icon);
    if (c.label) b.append(el('span', '', c.label));
    if (c.note) b.title = c.note;
    if (!c.label && c.note) b.setAttribute('aria-label', c.note);
    if (c.locked) {
      b.classList.add('lock');
      b.disabled = true;
    }
    b.onclick = () => {
      set(c.id);
      on(c.id);
    };
    row.append(b);
  }
  set(now);
  return { el: row, set };
}
export const dot = (c: ColorId, size = 26) => {
  const i = el('i', 'dot');
  i.style.cssText = `width:${size}px;height:${size}px;background:radial-gradient(circle at 50% 50%, #fff 0 8%, ${COLORS[c].hex} 34%, ${COLORS[c].hex}55 70%, transparent 72%)`;
  return i;
};
/** Разрез звезды: внешний слой снаружи. */
export function starIcon(layers: ColorId[], size = 30) {
  const n = layers.length,
    r = 15;
  let s = '';
  layers.forEach(
    (c, i) =>
      (s += `<circle cx="16" cy="16" r="${(r - (i * (r - 4)) / Math.max(1, n)).toFixed(1)}" fill="${COLORS[c].hex}" stroke="#0b0d18" stroke-width="1"/>`),
  );
  if (!n) s = `<circle cx="16" cy="16" r="14" fill="none" stroke="#f1e8d6" stroke-opacity=".35" stroke-dasharray="3 4"/>`;
  const d = el('i', 'staric');
  d.innerHTML = `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">${s}<circle cx="16" cy="16" r="2.6" fill="#2a2430" stroke="none"/></svg>`;
  return d;
}
export const starLabel = (s: Pick<Star, 'layers' | 'effect'>) =>
  `${s.layers.map(c => COLORS[c].name.toLowerCase()).join(' → ')}, ${EFFECTS[s.effect].name.toLowerCase()}`;
/** Строка с подписью слева. */
export function row(label: string, ...kids: (Node | null | false)[]) {
  const r = el('div', 'drow');
  if (label) r.append(el('span', 'dl', label));
  r.append(...(kids.filter(Boolean) as Node[]));
  return r;
}
/** Полоса прогресса с удобным коридором. */
export function meter(cls = '') {
  const m = el('div', 'meter ' + cls),
    i = el('i');
  m.append(i);
  return {
    el: m,
    set(k: number, tone: '' | 'good' | 'low' | 'high' = '') {
      i.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`;
      m.dataset.tone = tone;
    },
  };
}

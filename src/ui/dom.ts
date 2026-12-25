/** Элемент с классом и текстом. */
export function el(tag: string, cls = '', text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
export function btn(text: string, on: () => void, cls = 'btn') {
  const b = el('button', cls, text) as HTMLButtonElement;
  b.type = 'button';
  b.onclick = on;
  return b;
}
export const paras = (list: string[], cls = '') => list.map(t => el('p', cls, t));

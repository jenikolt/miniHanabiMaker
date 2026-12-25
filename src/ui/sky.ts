// Предпросмотр: как укладка раскроется в небе. Плоский холст, 20 кадров в секунду, без three.js.
import { COLORS, EMPTY, SLOTS, slotPos, type Shell, type Star } from '../game/schema';
const POS = Array.from({ length: SLOTS }, (_, i) => slotPos(i)),
  // по нескольку звёзд на гнездо, чуть разбросанных: как сечение настоящего раскрытия
  JIT = POS.map((p, s) =>
    Array.from({ length: p.ring === 3 ? 3 : 4 }, (_, k) => {
      const h = Math.sin(s * 91.7 + k * 37.3) * 43758.5453,
        g = Math.sin(s * 17.1 + k * 73.9) * 24634.6345,
        n = [24, 16, 8, 1][p.ring],
        a = p.a + (((k + 0.5) / 4 - 0.5) * Math.PI * 2 * (p.ring === 3 ? 0 : 1)) / n,
        r = p.ring === 3 ? 0.1 * (h - Math.floor(h)) : p.r * (0.93 + 0.1 * (h - Math.floor(h)));
      return {
        x: Math.sin(a + (p.ring === 3 ? k * 2.1 : 0)) * r,
        y: -Math.cos(a + (p.ring === 3 ? k * 2.1 : 0)) * r,
        f: g - Math.floor(g),
      };
    }),
  );
export interface SkyPreview {
  el: HTMLCanvasElement;
  set(slots: number[], stars: Star[]): void;
  update(dt: number): void;
}
export function skyPreview(size = 132): SkyPreview {
  const el = document.createElement('canvas'),
    px = Math.min(2, devicePixelRatio) * size;
  el.width = el.height = px;
  el.style.width = el.style.height = size + 'px';
  el.className = 'sky';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'Как шар раскроется в небе');
  const g = el.getContext('2d')!;
  let slots: number[] = [],
    stars: Star[] = [],
    t = 0,
    wait = 0;
  return {
    el,
    set(s, st) {
      slots = s.slice();
      stars = st;
    },
    update(dt) {
      t = (t + dt) % 4;
      wait -= dt;
      if (wait > 0) return;
      wait = 0.05;
      paint(g, px, slots, stars, t);
    },
  };
}
/** Один кадр: t 0..3 с от раскрытия, затем темнота. */
export function paint(g: CanvasRenderingContext2D, px: number, slots: number[], stars: Star[], t: number) {
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#080b18';
  g.fillRect(0, 0, px, px);
  g.globalCompositeOperation = 'lighter';
  const c = px / 2,
    open = 1 - Math.exp(-t * 3.2);
  g.lineCap = 'round';
  for (let s = 0; s < SLOTS; s++) {
    const st = slots[s] === EMPTY || slots[s] === undefined ? null : stars[slots[s]];
    if (!st) continue;
    const life = st.effect === 'kamuro' ? 3.4 : 2.9;
    for (const q of JIT[s]) {
      let k = t / life;
      if (k > 1) continue;
      const layer =
        st.layers[Math.min(st.layers.length - 1, Math.floor(k * st.layers.length + (q.f - 0.5) * (1 - st.even) * 0.8))] ?? st.layers[0];
      let a = Math.min(1, (1 - k) * 2.6) * (st.effect === 'glitter' ? (Math.sin(t * 21 + q.f * 40) > 0 ? 1 : 0.15) : 1);
      if (st.effect === 'senrin') a *= t < 0.9 ? 0.12 : 1;
      const fall = (st.effect === 'kamuro' ? 0.13 : 0.035) * t * t,
        R = c * 0.94,
        x = c + q.x * open * R,
        y = c + (q.y * open + fall) * R,
        col = st.effect === 'kamuro' && k > 0.3 ? '#ffb95c' : COLORS[layer].hex;
      g.globalAlpha = a;
      g.strokeStyle = g.fillStyle = col;
      if (st.effect === 'kiku' || st.effect === 'kamuro') {
        const o2 = 1 - Math.exp(-Math.max(0, t - 0.32) * 3.2),
          f2 = (st.effect === 'kamuro' ? 0.13 : 0.035) * Math.max(0, t - 0.32) ** 2;
        g.globalAlpha = a * 0.55;
        g.lineWidth = px * 0.008;
        g.beginPath();
        g.moveTo(c + q.x * o2 * R, c + (q.y * o2 + f2) * R);
        g.lineTo(x, y);
        g.stroke();
        g.globalAlpha = a;
      }
      const n = st.effect === 'senrin' && t > 0.9 ? 5 : 1;
      for (let i = 0; i < n; i++) {
        const w = n > 1 ? 0.075 * (1 - Math.exp(-(t - 0.9) * 4)) * R : 0,
          b = (i / n) * 6.283 + q.f * 6;
        g.beginPath();
        g.arc(x + Math.cos(b) * w, y + Math.sin(b) * w, px * (n > 1 ? 0.009 : 0.0155), 0, 6.283);
        g.fill();
      }
    }
  }
  g.globalAlpha = 1;
}
/** Неподвижная картинка шара для карточек. */
export function skyStill(s: Pick<Shell, 'slots' | 'stars'>, size = 72, t = 0.95) {
  const p = skyPreview(size);
  paint(p.el.getContext('2d')!, p.el.width, s.slots, s.stars, t);
  return p.el;
}

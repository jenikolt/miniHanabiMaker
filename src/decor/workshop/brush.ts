// Приёмы рисования тушью на холсте: бумага, дрожащая линия, вертикальные надписи, печать.
import { seeded } from './kit';
export type G = CanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number };
export const FONT = '"Yuji Syuku", "Yu Mincho", serif';
export const INK = '#1f1a17',
  RED = '#a92a1e';
export const rnd = seeded(8311955);
export const j = (k: number) => (rnd() * 2 - 1) * k;

/** Рисовать внутри листа: начало координат в его углу, края обрезаны. */
export function inside(g: G, b: Box, f: (w: number, h: number) => void) {
  g.save();
  g.beginPath();
  g.rect(b.x, b.y, b.w, b.h);
  g.clip();
  g.translate(b.x, b.y);
  f(b.w, b.h);
  g.restore();
}
/** Старая бумага: волокна, пятна, потемневшие края. */
export function paper(g: G, w: number, h: number, base = '#e6d8b8', age = 1) {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 260; i++) {
    const x = rnd() * w,
      y = rnd() * h,
      a = rnd() * 6.3,
      l = 2 + rnd() * 7;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,248,225,.22)' : 'rgba(110,80,40,.10)';
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + j(2), y + Math.sin(a) * l * 0.5 + j(2), x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  for (let i = 0; i < 5 * age; i++) blot(g, rnd() * w, rnd() * h, (0.06 + rnd() * 0.2) * Math.min(w, h), 'rgba(120,82,36,', 0.09);
  const e = Math.min(w, h) * 0.16;
  for (const [x0, y0, x1, y1] of [
    [0, 0, e, 0],
    [w, 0, w - e, 0],
    [0, 0, 0, e],
    [0, h, 0, h - e],
  ]) {
    const q = g.createLinearGradient(x0, y0, x1, y1);
    q.addColorStop(0, `rgba(105,70,30,${0.26 * age})`);
    q.addColorStop(1, 'rgba(105,70,30,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }
}
/** Размытое пятно; c — начало rgba-строки без прозрачности. */
export function blot(g: G, x: number, y: number, r: number, c: string, a: number) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c + a + ')');
  q.addColorStop(0.75, c + a * 0.7 + ')');
  q.addColorStop(1, c + '0)');
  g.fillStyle = q;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}
/** Линия кистью: толщина дышит, рука дрожит. */
export function stroke(g: G, pts: [number, number][], w: number, c = INK, wob = 0.6) {
  g.strokeStyle = c;
  g.lineCap = 'round';
  const N = Math.max(8, Math.round(pts.length * 1.0));
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i],
      [bx, by] = pts[i + 1],
      n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 6));
    for (let k = 0; k < n; k++) {
      const t = (i + k / n) / Math.max(1, pts.length - 1);
      g.lineWidth = w * (0.7 + 0.45 * Math.sin(t * 9 + pts.length) * 0.6 + rnd() * 0.22);
      g.beginPath();
      g.moveTo(ax + ((bx - ax) * k) / n + j(wob * 0.4), ay + ((by - ay) * k) / n + j(wob * 0.4));
      g.lineTo(ax + ((bx - ax) * (k + 1)) / n + j(wob * 0.4), ay + ((by - ay) * (k + 1)) / n + j(wob * 0.4));
      g.stroke();
    }
  }
  void N;
}
export function circle(g: G, x: number, y: number, r: number, w: number, c = INK, wob = 0.8, from = 0, to = Math.PI * 2) {
  const n = Math.max(14, Math.round(r / 2.2)),
    p: [number, number][] = [],
    ph = rnd() * 6;
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n,
      q = r + Math.sin(a * 2 + ph) * wob;
    p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  stroke(g, p, w, c, wob);
}
/** Вертикальная надпись сверху вниз, x — ось столбца. */
export function column(g: G, text: string, x: number, y: number, size: number, c = INK, step = 1.06) {
  g.font = `${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = c;
  [...text].forEach((q, i) => {
    g.save();
    g.translate(x + j(size * 0.02), y + size * (0.5 + i * step));
    g.rotate(q === 'ー' || q === '〜' ? Math.PI / 2 : j(0.025));
    g.fillText(q, 0, 0);
    g.restore();
  });
}
export function line(g: G, text: string, x: number, y: number, size: number, c = INK, align: CanvasTextAlign = 'left') {
  g.font = `${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = c;
  g.fillText(text, x, y);
}
/** Красная печать мастерской. */
export function seal(g: G, x: number, y: number, s: number, text = '花') {
  g.save();
  g.translate(x, y);
  g.rotate(j(0.06));
  g.globalAlpha = 0.86;
  g.fillStyle = RED;
  g.beginPath();
  g.roundRect(-s / 2, -s / 2, s, s, s * 0.14);
  g.fill();
  const n = text.length,
    cols = n > 2 ? 2 : 1,
    rows = Math.ceil(n / cols),
    f = (s * 0.86) / Math.max(rows, cols);
  g.fillStyle = '#f0e0c4';
  g.font = `${f}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [...text].forEach((q, i) => {
    const cx = cols === 1 ? 0 : i < rows ? f * 0.5 : -f * 0.5;
    g.fillText(q, cx, ((i % rows) - (rows - 1) / 2) * f);
  });
  g.restore();
}

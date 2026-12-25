// Праздничные маски из папье-маше: лиса, хёттоко, окамэ, они, тэнгу, кот.
import type { C2 } from './atlas';
const SKIN = ['#f7f0e2', '#e9b98c', '#f8efe4', '#c02c22', '#b3261d', '#f5efe3'];
export const MASKS = 6;
export function mask(c: C2, i: number, x: number, y: number, w: number, h: number) {
  const X = (q: number) => x + w * q,
    Y = (q: number) => y + h * q,
    r = w;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = SKIN[i];
  c.fillRect(x, y, w, h);
  const g = c.createRadialGradient(X(0.45), Y(0.4), r * 0.1, X(0.5), Y(0.5), r * 0.75);
  g.addColorStop(0, 'rgba(255,250,235,.25)');
  g.addColorStop(1, 'rgba(60,20,10,.35)');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  const el = (px: number, py: number, a: number, b: number, col: string, rot = 0) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(X(px), Y(py), w * a, w * b, rot, 0, 7);
      c.fill();
    },
    line = (pts: [number, number][], col: string, k: number) => {
      c.strokeStyle = col;
      c.lineWidth = w * k;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(X(pts[0][0]), Y(pts[0][1]));
      if (pts.length === 3) c.quadraticCurveTo(X(pts[1][0]), Y(pts[1][1]), X(pts[2][0]), Y(pts[2][1]));
      else pts.slice(1).forEach(p => c.lineTo(X(p[0]), Y(p[1])));
      c.stroke();
    },
    both = (f: (m: (q: number) => number, s: number) => void) => {
      f(q => q, 1);
      f(q => 1 - q, -1);
    };
  const RED = '#b8231b',
    INK = '#17110f';
  if (i === 0 || i === 5) {
    both((m, s) => {
      line(
        [
          [m(0.2), 0.45],
          [m(0.3), 0.4],
          [m(0.43), 0.5],
        ],
        INK,
        0.06,
      );
      line(
        [
          [m(0.16), 0.38],
          [m(0.28), 0.31],
          [m(0.42), 0.4],
        ],
        RED,
        0.04,
      );
      line(
        [
          [m(0.1), 0.62],
          [m(0.2), 0.64],
          [m(0.32), 0.61],
        ],
        RED,
        0.03,
      );
      line(
        [
          [m(0.12), 0.7],
          [m(0.22), 0.7],
          [m(0.32), 0.66],
        ],
        RED,
        0.03,
      );
      if (i === 5) el(m(0.3), 0.44, 0.07, 0.07, '#d9a531');
      if (i === 5) el(m(0.3), 0.44, 0.022, 0.06, INK);
      el(m(0.18), 0.16, 0.1, 0.06, RED, s * -0.7);
    });
    el(0.5, 0.2, 0.05, 0.1, RED);
    el(0.5, 0.66, 0.05, 0.035, INK);
    line(
      [
        [0.36, 0.76],
        [0.5, 0.71],
        [0.64, 0.76],
      ],
      RED,
      0.025,
    );
  } else if (i === 1) {
    both(m => {
      el(m(0.3), 0.42, 0.09, 0.07, '#fff8ea');
      el(m(0.31), 0.42, 0.04, 0.04, INK);
      line(
        [
          [m(0.16), 0.3],
          [m(0.28), 0.2],
          [m(0.42), 0.32],
        ],
        INK,
        0.05,
      );
      el(m(0.2), 0.6, 0.1, 0.08, 'rgba(200,60,40,.5)');
    });
    el(0.62, 0.74, 0.12, 0.1, '#b9543c');
    el(0.63, 0.74, 0.05, 0.045, INK);
    c.fillStyle = '#e9e4d8';
    c.fillRect(x, y, w, h * 0.13);
    for (let k = 0; k < 9; k++) el(0.06 + k * 0.11, 0.065 + (k % 2) * 0.03, 0.022, 0.022, '#27508a');
  } else if (i === 2) {
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w, Y(0.36));
    c.quadraticCurveTo(X(0.86), Y(0.18), X(0.5), Y(0.13));
    c.quadraticCurveTo(X(0.14), Y(0.18), x, Y(0.36));
    c.fill();
    both(m => {
      line(
        [
          [m(0.2), 0.46],
          [m(0.31), 0.4],
          [m(0.42), 0.47],
        ],
        INK,
        0.03,
      );
      el(m(0.3), 0.27, 0.06, 0.03, '#5a4a48');
      el(m(0.2), 0.62, 0.13, 0.11, 'rgba(226,110,100,.6)');
    });
    el(0.5, 0.72, 0.075, 0.05, RED);
    line(
      [
        [0.46, 0.6],
        [0.5, 0.62],
        [0.54, 0.6],
      ],
      '#a5705a',
      0.02,
    );
  } else {
    both(m => {
      line(
        [
          [m(0.12), 0.32],
          [m(0.28), 0.22],
          [m(0.46), 0.39],
        ],
        i === 3 ? '#e2b13c' : '#efe9dc',
        0.085,
      );
      el(m(0.3), 0.44, 0.1, 0.065, '#f3cf52');
      el(m(0.32), 0.44, 0.04, 0.045, INK);
      line(
        [
          [m(0.14), 0.58],
          [m(0.26), 0.56],
          [m(0.34), 0.64],
        ],
        'rgba(60,5,5,.6)',
        0.03,
      );
    });
    el(0.5, 0.58, 0.1, 0.075, i === 3 ? '#8f1a14' : '#c93c30');
    el(0.5, 0.76, 0.22, 0.09, INK);
    for (let k = 0; k < 5; k++) el(0.34 + k * 0.08, 0.725, 0.03, 0.035, '#f6edd6');
    both(m =>
      line(
        [
          [m(0.34), 0.8],
          [m(0.33), 0.7],
        ],
        '#f6edd6',
        0.05,
      ),
    );
    if (i === 4)
      line(
        [
          [0.32, 0.67],
          [0.5, 0.61],
          [0.68, 0.67],
        ],
        '#efe9dc',
        0.05,
      );
  }
  c.restore();
}

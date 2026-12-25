// Надписи и рисунки улицы: вывески, флаги, маски, веера — один лист 1024; бумажные фонари — второй лист.
import * as THREE from 'three';
import type { Rect } from './kit';
import { mask } from './masks';

const S = 1024;
export type C2 = CanvasRenderingContext2D;
type Px = readonly [number, number, number, number];
const CELLS: Record<string, Px> = {
  v0: [0, 0, 512, 112],
  v1: [512, 0, 512, 112],
  v2: [0, 112, 512, 112],
  v3: [512, 112, 512, 112],
  v4: [0, 224, 512, 112],
  v5: [512, 224, 512, 112],
  v6: [0, 336, 512, 112],
  v7: [512, 336, 512, 112],
  n0: [0, 448, 96, 400],
  n1: [96, 448, 96, 400],
  n2: [192, 448, 96, 400],
  n3: [288, 448, 96, 400],
  n4: [384, 448, 96, 400],
  n5: [480, 448, 96, 400],
  poster: [576, 448, 180, 260],
  fire: [756, 448, 72, 260],
  office: [828, 448, 72, 260],
  ice: [900, 448, 124, 124],
  fan0: [900, 572, 124, 136],
  t0: [576, 708, 56, 140],
  t1: [632, 708, 56, 140],
  t2: [688, 708, 56, 140],
  t3: [744, 708, 56, 140],
  barrel: [800, 708, 224, 140],
  m0: [0, 848, 128, 176],
  m1: [128, 848, 128, 176],
  m2: [256, 848, 128, 176],
  m3: [384, 848, 128, 176],
  m4: [512, 848, 128, 176],
  m5: [640, 848, 128, 176],
  noren: [768, 848, 256, 176],
};
export type CellName = keyof typeof CELLS;
/** UV-прямоугольник клетки, отступ в полпикселя. */
export const cell = (n: string): Rect => {
  const [x, y, w, h] = CELLS[n];
  return [(x + 0.7) / S, 1 - (y + h - 0.7) / S, (x + w - 0.7) / S, 1 - (y + 0.7) / S];
};
const F = '"Yuji Syuku", serif';
const seed = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/** Строка вписывается в прямоугольник; vertical — столбцом сверху вниз. */
function write(c: C2, t: string, x: number, y: number, w: number, h: number, color: string, vertical = false, halo?: string) {
  const l = [...t],
    n = l.length,
    s = vertical ? Math.min(w, h / n) : Math.min(h, w / n);
  c.font = `${s * 0.94}px ${F}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  l.forEach((q, i) => {
    const px = vertical ? x + w / 2 : x + (w * (i + 0.5)) / n,
      py = vertical ? y + (h * (i + 0.5)) / n : y + h / 2;
    if (halo) {
      c.strokeStyle = halo;
      c.lineWidth = s * 0.14;
      c.lineJoin = 'round';
      c.strokeText(q, px, py);
    }
    c.fillStyle = color;
    c.fillText(q, px, py);
  });
}
/** Ткань или бумага: лёгкая неровность тона и складки. */
function wear(c: C2, x: number, y: number, w: number, h: number, k = 1) {
  const r = seed(x * 7 + y * 13 + 5);
  for (let i = 0; i < 40; i++) {
    c.fillStyle = r() < 0.5 ? `rgba(60,40,20,${0.035 * k})` : `rgba(255,250,235,${0.04 * k})`;
    c.fillRect(x + r() * w, y, 3 + r() * w * 0.05, h);
  }
  c.fillStyle = `rgba(50,35,20,${0.12 * k})`;
  c.fillRect(x, y + h - 4, w, 4);
}
function waves(c: C2, x: number, y: number, w: number, h: number, r: number, col: string) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.strokeStyle = col;
  c.lineWidth = r * 0.12;
  for (let j = 0; j * r * 0.5 < h + r; j++)
    for (let i = -1; i * r * 2 < w + r * 2; i++)
      for (const q of [1, 0.66, 0.33]) {
        c.beginPath();
        c.arc(x + i * r * 2 + (j % 2 ? r : 0), y + j * r * 0.5 + r, r * q, Math.PI, 0);
        c.stroke();
      }
  c.restore();
}
/** Раскрытие ханаби линиями: афиша, веера. */
function bloom(c: C2, x: number, y: number, r: number, cols: string[]) {
  const n = 22;
  cols.forEach((col, k) => {
    const a = r * (1 - k * 0.3);
    c.strokeStyle = c.fillStyle = col;
    c.lineWidth = Math.max(1, r * 0.035);
    for (let i = 0; i < n; i++) {
      const t = ((i + k * 0.5) / n) * Math.PI * 2;
      c.beginPath();
      c.moveTo(x + Math.cos(t) * a * 0.72, y + Math.sin(t) * a * 0.72);
      c.lineTo(x + Math.cos(t) * a * 0.94, y + Math.sin(t) * a * 0.94);
      c.stroke();
      c.beginPath();
      c.arc(x + Math.cos(t) * a, y + Math.sin(t) * a, r * 0.05, 0, 7);
      c.fill();
    }
  });
}
type Val = [text: string, bg: string, ink: string, halo?: string, edge?: string];
const VAL: Val[] = [
  ['りんごあめ', '#b3221c', '#fff3d8', undefined, '#f0c25a'],
  ['金魚すくい', '#f3ead2', '#b8251d', undefined, '#2b5c8a'],
  ['お面', '#274a7c', '#fff6e0', '#14263f', '#e9b949'],
  ['やきそば', '#e9b23a', '#a81f16', '#fff3d6', '#a81f16'],
  ['ラムネ', '#e4efe9', '#1f5e8c', undefined, '#3b8f9c'],
  ['氷みず', '#f4f4ee', '#c02a22', undefined, '#3f7fb5'],
  ['わたあめ', '#d9688a', '#fff4ea', '#8d2f50', '#fbe3b4'],
  ['大会本部', '#efe6cf', '#1d1a17', undefined, '#a3211b'],
];
const NOB: [string, string, string, string?][] = [
  ['花火大会', '#a81f1b', '#fdf0d2'],
  ['納涼夏祭', '#23497a', '#f4efe0'],
  ['奉納花火', '#f1e8d2', '#231d18', '#a81f1b'],
  ['りんごあめ', '#f1e8d2', '#b3221c', '#e2a93b'],
  ['川の花火', '#2f6d5c', '#f7efda'],
  ['やきそば', '#eab63f', '#8e1a12', '#8e1a12'],
];
function drawSigns(c: C2) {
  c.fillStyle = '#d8ccb0';
  c.fillRect(0, 0, S, S);
  VAL.forEach(([t, bg, ink, halo, edge], i) => {
    const [x, y, w, h] = CELLS['v' + i];
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    if (i === 4 || i === 5) waves(c, x, y + h * 0.5, w, h * 0.5, 22, 'rgba(70,130,170,.4)');
    c.fillStyle = edge!;
    c.fillRect(x, y, w, 7);
    c.fillRect(x, y + h - 9, w, 9);
    const n = [...t].length,
      tw = Math.min(w * 0.86, n * h * 0.86);
    write(c, t, x + (w - tw) / 2, y + 8, tw, h - 18, ink, false, halo);
    wear(c, x, y, w, h);
  });
  NOB.forEach(([t, bg, ink, edge], i) => {
    const [x, y, w, h] = CELLS['n' + i];
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    if (edge) {
      c.fillStyle = edge;
      c.fillRect(x, y, w, 16);
      c.fillRect(x, y + h - 16, w, 16);
    } else waves(c, x, y + h - 70, w, 70, 16, 'rgba(255,240,210,.45)');
    write(c, t, x + 8, y + 24, w - 16, h - (edge ? 48 : 92), ink, true);
    wear(c, x, y, w, h);
  });
  {
    const [x, y, w, h] = CELLS.poster,
      g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#0f1c3c');
    g.addColorStop(0.7, '#2b3a63');
    g.addColorStop(1, '#7a4a4e');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    bloom(c, x + 62, y + 72, 52, ['#f2c14e', '#e4573d', '#f6ead0']);
    bloom(c, x + 132, y + 120, 34, ['#7fc6b4', '#f6ead0']);
    waves(c, x, y + h - 58, w, 58, 14, 'rgba(240,225,200,.5)');
    c.fillStyle = '#e9ddc1';
    c.fillRect(x + w - 44, y + 6, 38, 150);
    write(c, '花火大会', x + w - 42, y + 10, 34, 142, '#a31d18', true);
    write(c, '八月三十一日', x + 8, y + h - 46, w - 16, 30, '#fdf3da');
    c.strokeStyle = '#e9ddc1';
    c.lineWidth = 5;
    c.strokeRect(x + 2, y + 2, w - 4, h - 4);
  }
  for (const [n, t, bg, ink] of [
    ['fire', '火の用心', '#c02a20', '#fff6e2'],
    ['office', '御神酒', '#efe5cc', '#1f1a16'],
    ['t0', '十円', '#f6eed8', '#b3221c'],
    ['t1', '一本五円', '#f6eed8', '#231d18'],
    ['t2', '大当り', '#eec24d', '#a81f16'],
    ['t3', '冷やし', '#dcecf0', '#1f5e8c'],
  ]) {
    const [x, y, w, h] = CELLS[n];
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(x + 5, y + 5, w - 10, h - 10);
    write(c, t, x + 9, y + 12, w - 18, h - 24, ink, true);
    wear(c, x, y, w, h);
  }
  {
    const [x, y, w, h] = CELLS.ice;
    c.fillStyle = '#f6f6f0';
    c.fillRect(x, y, w, h);
    waves(c, x, y + 74, w, 50, 15, '#3f7fb5');
    write(c, '氷', x + 18, y + 6, w - 36, h - 30, '#c02a22');
  }
  {
    const [x, y, w, h] = CELLS.fan0;
    c.fillStyle = '#f4ecd6';
    c.fillRect(x, y, w, h);
    bloom(c, x + w / 2, y + h / 2, 54, ['#c23a2a', '#2f5f93', '#dba03a']);
  }
  {
    // обечайка бочонка сакэ: повторяется вокруг дважды
    const [x, y, w, h] = CELLS.barrel;
    c.fillStyle = '#e8dcbc';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#b3261d';
    c.beginPath();
    c.arc(x + w * 0.27, y + h / 2, 42, 0, 7);
    c.fill();
    write(c, '祝', x + w * 0.27 - 32, y + h / 2 - 32, 64, 64, '#fff2d6');
    write(c, '川花火', x + w * 0.62, y + 8, 60, h - 16, '#1e1a17', true);
    c.strokeStyle = 'rgba(120,90,50,.7)';
    c.lineWidth = 3;
    for (const q of [0.12, 0.88]) {
      c.beginPath();
      c.moveTo(x, y + h * q);
      c.lineTo(x + w, y + h * q);
      c.stroke();
    }
  }
  for (let i = 0; i < 6; i++) mask(c, i, ...(CELLS['m' + i] as [number, number, number, number]));
  {
    const [x, y, w, h] = CELLS.noren;
    c.fillStyle = '#22355c';
    c.fillRect(x, y, w, h);
    write(c, '御休み処', x + 14, y + 40, w - 28, 80, '#f0ead9');
    c.fillStyle = 'rgba(8,14,30,.8)';
    for (const q of [0.25, 0.5, 0.75]) c.fillRect(x + w * q - 1.5, y + 34, 3, h);
    wear(c, x, y, w, h, 1.4);
  }
}
/** Фонари: 4 клетки 256×256, рисунок вокруг повторён дважды; верх и низ — чёрные ободья. */
export const LANTERN_CELLS = 4;
function drawLanterns(c: C2, W: number, H: number) {
  const w = W / LANTERN_CELLS,
    looks: ((x: number) => void)[] = [
      x => {
        c.fillStyle = '#fff0d0';
        c.fillRect(x, 0, w, H);
        c.fillStyle = '#d0281c';
        c.fillRect(x, 0, w, H * 0.2);
        c.fillRect(x, H * 0.8, w, H * 0.2);
        for (const q of [0, 1]) write(c, '祭', x + (w / 2) * q + 14, H * 0.24, w / 2 - 28, H * 0.52, '#c2221a');
      },
      x => {
        c.fillStyle = '#e2351f';
        c.fillRect(x, 0, w, H);
        for (const q of [0, 1]) write(c, '花火', x + (w / 2) * q + 26, H * 0.17, w / 2 - 52, H * 0.66, '#2a0906', true);
      },
      x => {
        c.fillStyle = '#ffe9c0';
        c.fillRect(x, 0, w, H);
        for (const q of [0, 1]) write(c, '納涼', x + (w / 2) * q + 26, H * 0.17, w / 2 - 52, H * 0.66, '#241a14', true);
      },
      x => {
        for (let i = 0; i < 12; i++) {
          c.fillStyle = i % 2 ? '#fff2d8' : i % 4 ? '#3f86a8' : '#dd4a3a';
          c.fillRect(x + (w / 12) * i, 0, w / 12 + 1, H);
        }
      },
    ];
  looks.forEach((f, i) => {
    f(i * w);
    // рёбра-обручи и мягкая тень у ободьев: свеча стоит чуть ниже середины
    for (let k = 1; k < 15; k++) {
      c.fillStyle = 'rgba(60,15,0,.42)';
      c.fillRect(i * w, (H * k) / 15, w, 2);
    }
  });
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(40,6,0,.86)');
  g.addColorStop(0.3, 'rgba(60,12,0,.42)');
  g.addColorStop(0.58, 'rgba(60,15,0,0)');
  g.addColorStop(0.82, 'rgba(60,12,0,.36)');
  g.addColorStop(1, 'rgba(40,6,0,.8)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#0c0807';
  c.fillRect(0, 0, W, H * 0.07);
  c.fillRect(0, H * 0.93, W, H * 0.07);
}
function sheet(w: number, h: number, draw: (c: C2) => void) {
  const v = document.createElement('canvas');
  v.width = w;
  v.height = h;
  const c = v.getContext('2d')!,
    t = new THREE.CanvasTexture(v);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  draw(c);
  // шрифт подключает художник; как загрузится — перерисовать
  const again = () => {
    draw(c);
    t.needsUpdate = true;
  };
  document.fonts?.load(`40px "Yuji Syuku"`, '花火').then(
    l => l.length && again(),
    () => {},
  );
  document.fonts?.ready.then(again, () => {});
  return t;
}
export const signsTexture = () => sheet(S, S, drawSigns);
export const lanternTexture = () => sheet(1024, 256, c => drawLanterns(c, 1024, 256));

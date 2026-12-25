// Атлас W: чертежи сечений, календарь, плакат, свиток, таблички, фотографии прошлых праздников.
import { COLORS, RINGS } from '../../game/schema';
import { SHEETS } from './papers';
import { INK, RED, blot, circle, column, inside, j, line, paper, rnd, seal, stroke, type G } from './brush';

/** Сечение шара тушью по кольцам игры: стенка, звёзды, прокладки, заряд. fill — подцветка колец (внешнее → середина). */
function shellSection(g: G, x: number, y: number, R: number, fill: string[], detail = true) {
  // бумажная стенка: слои оклейки штрихами
  g.fillStyle = 'rgba(176,132,72,.35)';
  g.beginPath();
  g.arc(x, y, R * 1.14, 0, 7);
  g.arc(x, y, R * 1.02, 0, 7, true);
  g.fill();
  for (const k of detail ? [1.02, 1.05, 1.08, 1.11, 1.145] : [1.02, 1.13]) circle(g, x, y, R * k, k === 1.145 || k === 1.02 ? R * 0.012 + 0.5 : 0.7, INK, R * 0.004);
  // заряд: точки между кольцами
  g.fillStyle = 'rgba(40,32,28,.75)';
  for (let i = 0; i < R * (detail ? 5 : 2); i++) {
    const a = rnd() * 6.3,
      r = Math.sqrt(rnd()) * 0.98;
    if (RINGS.some(q => Math.abs(q.r - r) < 0.115)) continue;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * R, y + Math.sin(a) * r * R, R * 0.011 + 0.3, R * 0.007 + 0.25, rnd() * 3, 0, 7);
    g.fill();
  }
  RINGS.forEach((q, k) => {
    const s = R * [0.108, 0.108, 0.112, 0.13][k];
    if (q.r > 0 && detail) {
      circle(g, x, y, (q.r + 0.128) * R, 0.7, 'rgba(60,45,35,.6)', 0.5);
      circle(g, x, y, (q.r - 0.128) * R, 0.7, 'rgba(60,45,35,.6)', 0.5);
    }
    for (let i = 0; i < q.n; i++) {
      const a = (i / q.n) * Math.PI * 2 - Math.PI / 2,
        cx = x + Math.cos(a) * q.r * R,
        cy = y + Math.sin(a) * q.r * R;
      g.fillStyle = '#e9dcbd';
      g.beginPath();
      g.arc(cx, cy, s, 0, 7);
      g.fill();
      blot(g, cx + j(s * 0.1), cy + j(s * 0.1), s * 0.95, fill[k], 0.75);
      circle(g, cx, cy, s, R * 0.007 + 0.5, INK, s * 0.03);
      if (detail && k < 3) circle(g, cx, cy, s * 0.45, 0.8, 'rgba(31,26,23,.7)', 0.3);
    }
  });
}
const rgba = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},`;
};
/** Выноска: черта от точки к подписи. */
function leader(g: G, x0: number, y0: number, x1: number, y1: number, text: string, size: number, side: 1 | -1) {
  stroke(g, [[x0, y0], [x1, y1], [x1 + side * 12, y1]], 1.1, INK, 0.4);
  g.fillStyle = INK;
  g.beginPath();
  g.arc(x0, y0, 2.4, 0, 7);
  g.fill();
  line(g, text, x1 + side * 17, y1, size, INK, side > 0 ? 'left' : 'right');
}
/** Раскрытие в небе: лучи от середины. */
function burst(g: G, x: number, y: number, r: number, c: string, n = 30, w = 1.4, drop = 0.1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + j(0.04),
      q = r * (0.93 + rnd() * 0.1),
      gr = g.createLinearGradient(x, y, x + Math.cos(a) * q, y + Math.sin(a) * q);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.35, c.replace('A)', '.35)'));
    gr.addColorStop(1, c.replace('A)', '1)'));
    g.strokeStyle = gr;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15);
    g.quadraticCurveTo(x + Math.cos(a) * q * 0.6, y + Math.sin(a) * q * 0.6, x + Math.cos(a) * q, y + Math.sin(a) * q + r * drop);
    g.stroke();
    g.fillStyle = c.replace('A)', '1)');
    g.beginPath();
    g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q + r * drop, w * 1.2, 0, 7);
    g.fill();
  }
}
/** Ночная чёрно-белая фотография с белым полем. */
function photo(g: G, w: number, h: number, scene: (w: number, h: number) => void) {
  g.fillStyle = '#d8cfb9';
  g.fillRect(0, 0, w, h);
  const m = 9;
  g.save();
  g.beginPath();
  g.rect(m, m, w - m * 2, h - m * 2);
  g.clip();
  g.translate(m, m);
  scene(w - m * 2, h - m * 2);
  g.fillStyle = 'rgba(150,105,50,.16)';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,245,220,.07)' : 'rgba(0,0,0,.09)';
    g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4);
  }
  g.restore();
}
function person(g: G, x: number, y: number, s: number, c: string, happi = true) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x - s * 0.17, y - s * 0.78);
  g.quadraticCurveTo(x, y - s * 0.86, x + s * 0.17, y - s * 0.78);
  g.lineTo(x + s * 0.21, y - s * 0.36);
  g.lineTo(x + s * 0.13, y - s * 0.36);
  g.lineTo(x + s * 0.12, y);
  g.lineTo(x + s * 0.02, y);
  g.lineTo(x, y - s * 0.32);
  g.lineTo(x - s * 0.02, y);
  g.lineTo(x - s * 0.12, y);
  g.lineTo(x - s * 0.13, y - s * 0.36);
  g.lineTo(x - s * 0.21, y - s * 0.36);
  g.fill();
  g.fillStyle = '#b9b0a0';
  g.beginPath();
  g.ellipse(x, y - s * 0.91, s * 0.075, s * 0.09, 0, 0, 7);
  g.fill();
  g.fillStyle = happi ? '#e4ddcf' : '#2a2724';
  g.beginPath();
  g.ellipse(x, y - s * 0.955, s * 0.08, s * 0.05, 0, Math.PI, 0);
  g.fill();
  if (happi) {
    g.fillStyle = 'rgba(235,228,214,.8)';
    g.fillRect(x - s * 0.02, y - s * 0.76, s * 0.04, s * 0.38);
  }
}
export function drawWalls(g: G) {
  inside(g, SHEETS.section, (w, h) => {
    paper(g, w, h, '#e4d5b2');
    const x = 262,
      y = 268,
      R = 142;
    // тонкие оси циркуля
    stroke(g, [[x, 62], [x, h - 40]], 0.8, 'rgba(60,45,35,.45)', 0.3);
    stroke(g, [[70, y], [w - 66, y]], 0.8, 'rgba(60,45,35,.45)', 0.3);
    shellSection(g, x, y, R, [rgba(COLORS.red.hex), rgba(COLORS.gold.hex), rgba(COLORS.blue.hex), rgba(COLORS.silver.hex)]);
    // фитиль и ушко
    g.fillStyle = '#d9c79c';
    g.fillRect(x - 6, y - R * 1.36, 12, R * 0.36);
    stroke(g, [[x - 6, y - R * 1.0], [x - 6, y - R * 1.36], [x + 6, y - R * 1.36], [x + 6, y - R * 1.0]], 1.8);
    leader(g, x + 4, y - R * 1.3, x + 62, y - R * 1.42, '導火線', 19, 1);
    leader(g, x + R * 0.88 * 0.7, y - R * 0.88 * 0.7, 408, 138, '親星', 23, 1);
    leader(g, x + R * 0.6, y + 2, 420, 236, '中', 23, 1);
    leader(g, x + R * 0.32 * 0.7, y + R * 0.32 * 0.7, 408, 352, '芯', 23, 1);
    leader(g, x - R * 0.72, y - R * 0.16, 92, 196, '割薬', 21, -1);
    leader(g, x - R * 1.08 * 0.72, y + R * 1.08 * 0.7, 96, 400, '玉皮', 21, -1);
    // размерная черта
    stroke(g, [[x - R * 1.14, y + R * 1.3], [x + R * 1.14, y + R * 1.3]], 1.2);
    for (const q of [-1, 1]) stroke(g, [[x + q * R * 1.14, y + R * 1.24], [x + q * R * 1.14, y + R * 1.36]], 1.4);
    g.fillStyle = '#e4d5b2';
    g.fillRect(x - 34, y + R * 1.3 - 14, 68, 28);
    line(g, '五寸', x, y + R * 1.3, 24, INK, 'center');
    column(g, '割物断面之図', w - 32, 34, 34);
    column(g, '八月', 30, 34, 21);
    seal(g, w - 32, 300, 34, '花火');
  });
  inside(g, SHEETS.scroll, (w, h) => {
    // свиток: ткань-обрамление и белое поле с одной строкой
    g.fillStyle = '#4c5566';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(210,200,170,.16)';
    for (let i = -h; i < w; i += 9) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.moveTo(i + h, 0);
      g.lineTo(i, h);
      g.stroke();
    }
    g.fillStyle = '#a88a55';
    g.fillRect(14, 78, w - 28, 352);
    g.save();
    g.translate(18, 90);
    g.beginPath();
    g.rect(0, 0, w - 36, 328);
    g.clip();
    paper(g, w - 36, 328, '#eadfc4', 0.7);
    column(g, '一夜の花', (w - 36) / 2 + 3, 16, 66, INK, 1.04);
    seal(g, 22, 298, 22, '川');
    g.restore();
  });
  inside(g, SHEETS.calendar, (w, h) => {
    paper(g, w, h, '#e9dfc6', 0.7);
    // картинка: река и первый залп
    g.fillStyle = '#25344f';
    g.fillRect(8, 8, w - 16, 74);
    burst(g, 60, 34, 21, 'rgba(236,120,80,A)', 22, 1.1);
    burst(g, 122, 30, 15, 'rgba(240,205,120,A)', 18, 1);
    g.fillStyle = '#131c2e';
    g.fillRect(8, 64, w - 16, 18);
    line(g, '昭和三十年', 12, 98, 16);
    line(g, '八月', w - 12, 99, 27, RED, 'right');
    // август 1955: 1-е — понедельник
    [...'日月火水木金土'].forEach((d, i) => line(g, d, 20 + i * 25.3, 122, 14, i ? INK : RED, 'center'));
    for (let d = 1; d <= 31; d++) {
      const c = d % 7,
        x = 20 + c * 25.3,
        y = 144 + Math.floor(d / 7) * 23;
      line(g, String(d), x, y, 16, c ? INK : RED, 'center');
      if (d < 31) {
        g.strokeStyle = 'rgba(40,60,120,.5)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x - 8 + j(2), y + 7);
        g.lineTo(x + 8 + j(2), y - 7);
        g.stroke();
      } else {
        circle(g, x, y, 12, 2.4, RED, 0.8);
        line(g, '祭', x + 23, y, 17, RED, 'center');
      }
    }
  });
  inside(g, SHEETS.poster, (w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#131b3a');
    q.addColorStop(0.7, '#33406c');
    q.addColorStop(1, '#8a5a56');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    burst(g, 68, 82, 58, 'rgba(255,138,92,A)', 34, 1.7);
    burst(g, 68, 82, 31, 'rgba(255,222,150,A)', 22, 1.5);
    burst(g, 124, 142, 30, 'rgba(142,214,206,A)', 24, 1.2);
    g.fillStyle = '#0c1226';
    g.fillRect(0, 194, w, 60);
    g.beginPath(); // мост дугой
    g.moveTo(0, 196);
    g.quadraticCurveTo(w / 2, 172, w, 194);
    g.lineTo(w, 199);
    g.quadraticCurveTo(w / 2, 179, 0, 201);
    g.fill();
    for (let i = 0; i < 9; i++) g.fillRect(10 + i * 22, 185, 2.4, 22);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,${150 + rnd() * 70},90,${0.2 + rnd() * 0.5})`;
      g.fillRect(rnd() * w, 206 + rnd() * 44, 4 + rnd() * 12, 1.3);
    }
    column(g, '花火大会', w - 24, 12, 38, '#f5e6c2');
    line(g, '八月三十一日', 10, 238, 18, '#f5e6c2');
  });
  inside(g, SHEETS.sign, (w, h) => {
    g.fillStyle = '#e6decb';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#a3261b';
    g.fillRect(6, 6, w - 12, h - 12);
    column(g, '火気厳禁', w / 2, 24, 82, '#f3e7cf', 1.05);
    for (let i = 0; i < 130; i++) {
      g.fillStyle = rnd() < 0.6 ? 'rgba(60,22,14,.35)' : 'rgba(230,215,190,.3)';
      const s = rnd() * 3;
      g.fillRect(rnd() * w, rnd() < 0.5 ? rnd() * 20 : h - rnd() * 24, s, s);
    }
  });
  inside(g, SHEETS.ofuda, (w, h) => {
    paper(g, w, h, '#ece2ca', 0.8);
    column(g, '秋葉神社', w / 2, 14, 29);
    column(g, '火防守護', w / 2, 140, 25);
    seal(g, w / 2, 126, 27, '火');
  });
  inside(g, SHEETS.care, (w, h) => {
    paper(g, w, h, '#e5d9bb', 1);
    column(g, '火の用心', w / 2, 12, 50, INK, 1.1);
  });
  inside(g, SHEETS.heights, (w, h) => {
    // высоты подъёма по размеру шара: дуги и цветы разной величины
    paper(g, w, h, '#e2d3b0');
    stroke(g, [[18, 222], [w - 60, 222]], 1.8);
    const cols = [COLORS.red, COLORS.gold, COLORS.green, COLORS.violet, COLORS.blue];
    ['三寸', '四寸', '五寸', '七寸', '尺玉'].forEach((t, i) => {
      const x = 40 + i * 62,
        top = 172 - i * 29,
        r = 11 + i * 6.3;
      stroke(g, [[x, 220], [x - 3, (220 + top) / 2], [x, top + 3]], 1.1, 'rgba(31,26,23,.75)', 1);
      for (let k = 0; k < 16 + i * 4; k++) {
        const a = (k / (16 + i * 4)) * 6.283;
        stroke(g, [[x + Math.cos(a) * r * 0.3, top + Math.sin(a) * r * 0.3], [x + Math.cos(a) * r, top + Math.sin(a) * r]], 0.9, INK, 0.3);
        g.fillStyle = cols[i].hex;
        g.globalAlpha = 0.75;
        g.beginPath();
        g.arc(x + Math.cos(a) * (r + 3), top + Math.sin(a) * (r + 3), 1.9, 0, 7);
        g.fill();
        g.globalAlpha = 1;
      }
      line(g, t, x, 237, 15, INK, 'center');
    });
    column(g, '打上の高さ', w - 24, 16, 30);
    seal(g, w - 24, 200, 26, '花火');
  });
  inside(g, SHEETS.recipe, (w, h) => {
    // порядок цветов в звезде: половинки с кольцами (сверху — что загорится первым)
    paper(g, w, h, '#e6d9ba');
    const rows: (keyof typeof COLORS)[][] = [
      ['red', 'green', 'silver'],
      ['gold', 'blue', 'red'],
      ['silver', 'violet', 'aqua'],
      ['green', 'pink', 'gold'],
    ];
    rows.forEach((ls, i) => {
      const x = 48 + i * 78;
      ls.forEach((c, k) => {
        const r = 30 - k * 9;
        g.fillStyle = '#e6d9ba';
        g.beginPath();
        g.arc(x, 74, r, 0, 7);
        g.fill();
        blot(g, x, 74, r, rgba(COLORS[c].hex), 0.62);
        circle(g, x, 74, r, 1.3, INK, 0.5);
        line(g, COLORS[c].kanji, x, 132 + k * 30, 23, INK, 'center');
        if (k < 2) stroke(g, [[x, 144 + k * 30], [x, 149 + k * 30]], 1.2);
      });
      stroke(g, [[x + 39, 30], [x + 39, 216]], 0.6, 'rgba(60,45,35,.4)', 0.4);
    });
    column(g, '星の色', w - 24, 18, 32);
    line(g, '外から内へ', 16, 234, 18);
    seal(g, w - 26, 206, 26, '星');
  });
  inside(g, SHEETS.photoTeam, (w0, h0) =>
    photo(g, w0, h0, (w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#c9c1b0');
      q.addColorStop(0.7, '#9b9385');
      q.addColorStop(1, '#5d574e');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#877f72';
      g.beginPath();
      g.moveTo(0, 56);
      g.quadraticCurveTo(60, 34, 110, 52);
      g.quadraticCurveTo(150, 40, w, 58);
      g.lineTo(w, 90);
      g.lineTo(0, 90);
      g.fill();
      for (let i = 0; i < 5; i++) {
        // мортиры в рамах
        g.fillStyle = '#2c2925';
        g.fillRect(112 + i * 15, 66 - (i % 2) * 4, 10, 50);
        g.fillStyle = '#4b463f';
        g.fillRect(112 + i * 15, 66 - (i % 2) * 4, 3, 50);
      }
      [18, 38, 60, 82, 99].forEach((x, i) => person(g, x, 120 + (i % 2) * 4, 74 + (i % 3) * 5, ['#2d2a27', '#3d3934', '#26231f'][i % 3]));
    }),
  );
  inside(g, SHEETS.photoBurst, (w0, h0) =>
    photo(g, w0, h0, (w, h) => {
      g.fillStyle = '#171614';
      g.fillRect(0, 0, w, h);
      blot(g, 100, 50, 80, 'rgba(210,205,190,', 0.25);
      burst(g, 100, 50, 46, 'rgba(238,232,215,A)', 46, 1.1, 0.16);
      burst(g, 100, 50, 22, 'rgba(255,252,240,A)', 24, 1.2, 0.05);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgba(230,224,205,${rnd() * 0.45})`;
        g.fillRect(100 + j(50), 104 + rnd() * 26, 3 + rnd() * 9, 1.2);
      }
      g.fillStyle = '#080807';
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 5) g.lineTo(x, 116 - Math.abs(Math.sin(x * 0.31)) * 7 - rnd() * 3);
      g.lineTo(w, h);
      g.fill();
    }),
  );
  inside(g, SHEETS.photoBoat, (w0, h0) =>
    photo(g, w0, h0, (w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#b9b1a0');
      q.addColorStop(1, '#6f685c');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d6cfbf';
      g.fillRect(24, 22, 144, 74); // храмовый занавес
      g.fillStyle = '#4a453e';
      for (let i = 0; i < 6; i++) g.fillRect(24 + i * 27, 22, 9, 74);
      g.fillStyle = '#5a5349';
      g.fillRect(0, 108, w, 30);
      // большой шар на подставке и двое рядом
      const c = g.createRadialGradient(86, 74, 4, 96, 84, 36);
      c.addColorStop(0, '#efe8d8');
      c.addColorStop(1, '#8d8474');
      g.fillStyle = c;
      g.beginPath();
      g.arc(96, 84, 31, 0, 7);
      g.fill();
      column(g, '奉納', 96, 60, 21, '#2b2723');
      person(g, 44, 122, 82, '#2b2824');
      person(g, 150, 122, 80, '#37332d');
    }),
  );
  inside(g, SHEETS.small, (w, h) => {
    paper(g, w, h, '#e7dab9');
    shellSection(g, w / 2 - 10, h / 2 + 4, 72, [rgba(COLORS.violet.hex), rgba(COLORS.silver.hex), rgba(COLORS.gold.hex), rgba(COLORS.red.hex)], false);
    column(g, '八重芯', w - 19, 12, 26);
    seal(g, 22, h - 22, 22, '星');
  });
  inside(g, SHEETS.moon, (w, h) => {
    // эскиз тушью: один цветок над рекой
    paper(g, w, h, '#ebe1c8', 0.8);
    blot(g, 104, 92, 90, 'rgba(70,70,80,', 0.16);
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 6.283,
        r = 62 + j(5);
      stroke(g, [[104 + Math.cos(a) * 12, 92 + Math.sin(a) * 12], [104 + Math.cos(a) * r * 0.6, 92 + Math.sin(a) * r * 0.6], [104 + Math.cos(a) * r, 94 + Math.sin(a) * r + 6]], 1.5, `rgba(31,26,23,${0.45 + rnd() * 0.5})`, 0.8);
      if (i % 2) blot(g, 104 + Math.cos(a) * (r + 5), 95 + Math.sin(a) * (r + 5) + 6, 3.6, 'rgba(180,40,28,', 0.85);
    }
    for (let k = 0; k < 9; k++) stroke(g, [[20 + rnd() * 50, 214 + k * 7], [90 + rnd() * 40, 212 + k * 7 + j(2)], [140 + rnd() * 50, 215 + k * 7]], 1.1 + rnd() * 1.6, `rgba(31,26,23,${0.2 + rnd() * 0.35})`, 1);
    stroke(g, [[58, 252], [82, 260], [122, 259], [142, 249]], 5, INK, 1); // лодка
    stroke(g, [[100, 258], [100, 236]], 3, INK, 0.6);
    seal(g, w - 26, h - 28, 26, '川');
  });
  inside(g, SHEETS.seal, (w, h) => {
    // нобори — вертикальное полотнище мастерской
    g.fillStyle = '#26385a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)';
      g.fillRect(rnd() * w, rnd() * h, 1.5, 6);
    }
    g.strokeStyle = '#e8dfc9';
    g.lineWidth = 11;
    g.beginPath();
    g.arc(w / 2, 104, 74, 0, 7);
    g.stroke();
    line(g, '玉', w / 2, 106, 104, '#e8dfc9', 'center');
    column(g, '花火', w / 2, 206, 138, '#e8dfc9', 1.02);
  });
}

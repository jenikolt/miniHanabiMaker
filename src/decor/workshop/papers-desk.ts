// Атлас L: газета, письма, книги, ярлыки коробов с кандзи цветов, метки мастера на шарах.
import { COLORS, COLOR_IDS } from '../../game/schema';
import { LABELS, MARKS, SHEETS, SLIPS } from './papers';
import { FONT, INK, RED, blot, circle, column, inside, j, line, paper, rnd, seal, stroke, type G } from './brush';

/** Мелкий вертикальный набор: столбцы тёмных чёрточек. */
function type(g: G, x: number, y: number, w: number, h: number, step = 6) {
  for (let cx = x + w - step / 2; cx > x; cx -= step) {
    const end = rnd() < 0.12 ? y + h * (0.3 + rnd() * 0.6) : y + h;
    for (let cy = y; cy < end; cy += step * 0.92) {
      g.fillStyle = `rgba(38,34,30,${0.35 + rnd() * 0.4})`;
      const s = step * 0.62;
      g.fillRect(cx - s / 2, cy, s, 0.9);
      g.fillRect(cx - s / 2 + rnd() * s * 0.5, cy, 0.9, s);
      if (rnd() < 0.6) g.fillRect(cx - s / 2, cy + s * 0.55, s, 0.8);
    }
  }
}
function news(g: G, w: number, h: number) {
  paper(g, w, h, '#d3c8ab', 0.9);
  g.strokeStyle = 'rgba(38,34,30,.7)';
  g.lineWidth = 1.2;
  g.strokeRect(10, 10, w - 20, h - 20);
  column(g, '川町新聞', w - 42, 22, 46);
  column(g, '八月三十一日', w - 42, 236, 17);
  column(g, '今夜花火大会', w - 104, 20, 40);
  column(g, '二万人の人出', w - 146, 22, 24);
  g.fillStyle = '#2c2a28';
  g.fillRect(180, 22, 164, 118);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.3;
    g.strokeStyle = 'rgba(214,205,180,.8)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(262 + Math.cos(a) * 9, 72 + Math.sin(a) * 9);
    g.lineTo(262 + Math.cos(a) * 42, 74 + Math.sin(a) * 42);
    g.stroke();
  }
  type(g, 184, 148, 158, 112);
  for (let k = 0; k < 3; k++) {
    const y = [22, 272, 392][k],
      hh = [238, 108, 100][k];
    if (k) {
      g.fillStyle = 'rgba(38,34,30,.6)';
      g.fillRect(14, y - 7, w - (k ? 28 : 28), 1);
    }
    type(g, 20, y, k ? w - 90 - 40 : 148, hh);
  }
  column(g, '夏の暑さ八月末まで', 372, 272, 13);
}
export function drawDesk(g: G) {
  inside(g, SHEETS.news, (w, h) => news(g, w, h));
  inside(g, SHEETS.letter, (w, h) => {
    paper(g, w, h, '#efe6cf', 0.6);
    g.strokeStyle = 'rgba(170,60,40,.35)';
    g.lineWidth = 1;
    for (let x = 14; x < w; x += 25) {
      g.beginPath();
      g.moveTo(x, 12);
      g.lineTo(x, h - 12);
      g.stroke();
    }
    ['拝啓', '花火一玉御注文', '申上候', '赤き花の内に', '青き星を願ひ', '夏の終りに', '敬具'].forEach((t, i) =>
      column(g, t, w - 27 - i * 25, i === 0 || i === 6 ? 16 : 26, 21, INK, 1.12),
    );
    seal(g, 24, h - 34, 21, '印');
  });
  inside(g, SHEETS.envelope, (w, h) => {
    paper(g, w, h, '#cdb585', 0.7);
    column(g, '花火師', w / 2 + 6, 46, 26);
    column(g, '御中', w / 2 + 6, 134, 24);
    g.strokeStyle = RED;
    g.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) g.strokeRect(w - 40 + i * 11, 10, 8, 12);
    g.fillStyle = '#5b7d6a';
    g.fillRect(8, 8, 24, 30);
    line(g, '十円', 20, 23, 10, '#efe6cf', 'center');
    circle(g, 32, 36, 13, 1.6, 'rgba(20,20,20,.7)', 0.4);
  });
  inside(g, SHEETS.ledger, (w, h) => {
    paper(g, w, h, '#9d8a62', 1.4);
    g.fillStyle = '#e8dcbf';
    g.fillRect(26, 14, w - 52, h - 40);
    column(g, '大福帳', w / 2, 24, 42);
    g.fillStyle = INK;
    for (let i = 0; i < 5; i++) g.fillRect(w - 9, 14 + i * 42, 9, 2);
  });
  inside(g, SHEETS.notes, (w, h) => {
    paper(g, w, h, '#e9dec3', 0.7);
    ['五寸 三玉', '尺玉 一玉', '柳 二', '菊 四', '夕方まで'].forEach((t, i) => column(g, t.replace(' ', '　'), w - 18 - i * 21, 14, 17));
    circle(g, w - 39, 50, 24, 1.8, RED, 1);
  });
  inside(g, SHEETS.washi, (w, h) => paper(g, w, h, '#efe7d2', 0.35));
  inside(g, SHEETS.kraft, (w, h) => {
    paper(g, w, h, '#b38c57', 0.6);
    for (let i = 0; i < 9; i++) stroke(g, [[rnd() * w, 0], [rnd() * w, h]], 0.8, 'rgba(80,52,22,.28)', 0.5);
  });
  inside(g, SHEETS.page, (w, h) => {
    // раскрытый альбом образцов: сечения-миниатюры
    paper(g, w, h, '#eadfc3', 0.6);
    g.fillStyle = 'rgba(70,45,20,.35)';
    g.fillRect(w / 2 - 1.5, 0, 3, h);
    const cs = [
      ['#c43a2a', '#d9a441', '#3b5fae'],
      ['#7a4fa0', '#b9bcc2', '#c43a2a'],
      ['#4f8f56', '#c46f8c', '#d9a441'],
      ['#d9a441', '#c43a2a', '#5aa9a4'],
    ];
    cs.forEach((c, i) => {
      const x = [34, 88, 162, 216][i],
        y = 62;
      [22, 14, 7].forEach((r, k) => {
        for (let q = 0; q < [16, 10, 5][k]; q++) {
          const a = (q / [16, 10, 5][k]) * 6.283;
          g.fillStyle = c[k];
          g.beginPath();
          g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3.1, 0, 7);
          g.fill();
        }
      });
      circle(g, x, y, 27, 1.2, INK, 0.4);
      column(g, ['花一', '夜川', '夏星', '金波'][i], x, 100, 24);
    });
  });
  inside(g, SHEETS.postcard, (w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#e3b98c');
    q.addColorStop(0.6, '#d9cdb0');
    q.addColorStop(1, '#6f94a5');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#5d7488';
    g.beginPath();
    g.moveTo(20, 66);
    g.lineTo(64, 24);
    g.lineTo(76, 24);
    g.lineTo(122, 66);
    g.fill();
    g.fillStyle = '#f2ece0';
    g.beginPath();
    g.moveTo(50, 38);
    g.lineTo(64, 24);
    g.lineTo(76, 24);
    g.lineTo(90, 38);
    g.lineTo(78, 34);
    g.lineTo(70, 41);
    g.lineTo(61, 34);
    g.fill();
    g.strokeStyle = '#efe6d2';
    g.lineWidth = 6;
    g.strokeRect(0, 0, w, h);
  });
  inside(g, SHEETS.dial, (w, h) => {
    g.fillStyle = '#e9e0c8';
    g.fillRect(0, 0, w, h);
    circle(g, 58, 58, 53, 1.4, INK, 0);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 6.283;
      stroke(g, [[58 + Math.cos(a) * 49, 58 + Math.sin(a) * 49], [58 + Math.cos(a) * 52, 58 + Math.sin(a) * 52]], i % 5 ? 0.7 : 1.8, INK, 0);
    }
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * 6.283 - 1.571;
      line(g, String(i), 58 + Math.cos(a) * 40, 59 + Math.sin(a) * 40, 14, INK, 'center');
    }
    line(g, '八日巻', 58, 78, 9, INK, 'center');
  });
  inside(g, SHEETS.crate, (w, h) => {
    paper(g, w, h, '#b9935c', 1);
    circle(g, w / 2, h / 2, 33, 3.4, INK, 0.6);
    line(g, '玉', w / 2, h / 2 + 1, 42, INK, 'center');
  });
  inside(g, SHEETS.melon, (w, h) => {
    g.fillStyle = '#bb3a30';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9dcae';
    g.fillRect(0, h - 11, w, 4);
    g.fillStyle = '#39613a';
    g.fillRect(0, h - 7, w, 7);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = '#231713';
      g.beginPath();
      g.ellipse(8 + rnd() * (w - 16), 10 + rnd() * 32, 1.7, 3, j(0.5), 0, 7);
      g.fill();
    }
  });
  // ярлыки: знак цвета и мазок пробы внизу
  COLOR_IDS.forEach((id, i) =>
    inside(g, LABELS[i], (w, h) => {
      paper(g, w, h, '#e8dcbf', 0.6);
      g.strokeStyle = 'rgba(31,26,23,.8)';
      g.lineWidth = 2;
      g.strokeRect(5, 5, w - 10, h - 10);
      g.font = `72px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = INK;
      g.fillText(COLORS[id].kanji, w / 2, 48);
      const n = parseInt(COLORS[id].hex.slice(1), 16),
        dim = `rgb(${((n >> 16) & 255) * 0.8 + 16},${((n >> 8) & 255) * 0.74 + 16},${(n & 255) * 0.74 + 16})`;
      stroke(g, [[20, 103], [40, 100], [62, 104], [82, 101]], 15, dim, 2);
    }),
  );
  ['五寸 紅', '四寸 金', '八月 乾', '親星 緑', '芯 銀', '三寸 青', '尺 柳', '千輪 小'].forEach((t, i) =>
    inside(g, SLIPS[i], (w, h) => {
      paper(g, w, h, i % 3 === 1 ? '#d9c08c' : '#e9dfc6', 0.5);
      line(g, t, w / 2, h / 2 + 1, 27, INK, 'center');
    }),
  );
  // красные метки кистью на оклеенных шарах (фон прозрачный)
  ['ギ先ピ', 'キ先青', '紅 銀', '五寸', 'アオ', '八重'].forEach((t, i) =>
    inside(g, MARKS[i], (w, h) => {
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(j(0.25));
      line(g, t.replace(' ', ''), 0, 0, 40, RED, 'center');
      g.restore();
      if (i % 2) stroke(g, [[30, 96], [60, 101], [96, 94]], 4, RED, 1);
    }),
  );
  // лицо дарума: брови-журавли, усы-черепаха, закрашен один глаз
  inside(g, SHEETS.daruma, (w, h) => {
    const x = w / 2;
    g.fillStyle = '#e9d9bd';
    g.beginPath();
    g.moveTo(x, 30);
    g.bezierCurveTo(x + 40, 6, x + 88, 26, x + 84, 76);
    g.bezierCurveTo(x + 82, 118, x + 44, 132, x, 130);
    g.bezierCurveTo(x - 44, 132, x - 82, 118, x - 84, 76);
    g.bezierCurveTo(x - 88, 26, x - 40, 6, x, 30);
    g.fill();
    blot(g, x - 44, 100, 26, 'rgba(214,120,96,', 0.35);
    blot(g, x + 44, 100, 26, 'rgba(214,120,96,', 0.35);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) stroke(g, [[x + s * 10, 48 - i], [x + s * (36 + i * 3), 28 + i * 2.5], [x + s * (70 - i), 44 + i * 4]], 3.4, INK, 0.8);
      for (let i = 0; i < 5; i++) stroke(g, [[x + s * 9, 106], [x + s * (32 + i * 4), 100 + i * 5], [x + s * (58 + i * 4), 88 + i * 9]], 2.4, INK, 0.8);
      g.fillStyle = '#fbf6e8';
      g.beginPath();
      g.arc(x + s * 32, 72, 19, 0, 7);
      g.fill();
      circle(g, x + s * 32, 72, 19, 2.4, INK, 0.3);
    }
    g.fillStyle = INK;
    g.beginPath();
    g.arc(x - 31, 73, 12.5, 0, 7);
    g.fill();
    stroke(g, [[x - 7, 92], [x, 96], [x + 7, 92]], 2.6, INK, 0.3);
    stroke(g, [[x - 15, 117], [x, 113], [x + 15, 117]], 3.4, RED, 0.4);
    line(g, '福', x, 156, 34, '#c9983e', 'center');
  });
}

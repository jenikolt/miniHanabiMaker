// Иконки из одного SVG: раскрытие с двойной сердцевиной над рекой.
import sharp from 'sharp';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { ROOT } from './bundle.mjs';
const ring = (n, r0, r1, w, c, off = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + off) / n) * Math.PI * 2,
      s = Math.sin(a),
      k = -Math.cos(a);
    return `<path d="M${256 + s * r0} ${232 + k * r0}L${256 + s * r1} ${232 + k * r1}" stroke="${c}" stroke-width="${w}"/><circle cx="${256 + s * r1}" cy="${232 + k * r1}" r="${w * 0.95}" fill="${c}"/>`;
  }).join('');
const art =
  pad => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><radialGradient id="g" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#3a2a5c"/><stop offset=".45" stop-color="#18204a"/><stop offset="1" stop-color="#0b0d18"/></radialGradient></defs>
<rect width="512" height="512" fill="url(#g)"/><g transform="translate(256 256) scale(${pad}) translate(-256 -256)" stroke-linecap="round">
${ring(20, 118, 196, 9, '#ff5a3c')}${ring(12, 62, 104, 9, '#ffc45e', 0.5)}${ring(6, 20, 42, 9, '#7fd6ff')}
<path d="M70 456H442M130 484H382" stroke="#ff8a5c" stroke-opacity=".55" stroke-width="8"/></g></svg>`;
const out = path.join(ROOT, 'assets/icons');
mkdirSync(out, { recursive: true });
await Promise.all(
  [
    ['icon-192', 192, 1.04],
    ['icon-512', 512, 1.04],
    ['icon-maskable', 512, 0.8],
    ['apple-touch-icon', 180, 0.98],
  ].map(([n, s, p]) =>
    sharp(Buffer.from(art(p)), { density: 200 })
      .resize(s, s)
      .flatten({ background: '#0b0d18' })
      .png({ palette: true, quality: 92 })
      .toFile(path.join(out, n + '.png')),
  ),
);
console.log('иконки готовы');

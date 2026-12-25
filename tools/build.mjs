// Сайт → dist/site (GitHub Pages, PWA). Автономная страница → dist/miniHanabiMaker.html (открывается двойным щелчком).
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { bundle, html, ROOT, textures } from './bundle.mjs';
const site = path.join(ROOT, 'dist/site'),
  A = path.join(ROOT, 'assets');
rmSync(site, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
const { js, css } = await bundle({ minify: true }),
  put = (f, d) => writeFileSync(path.join(site, f), d);
cpSync(path.join(A, 'icons'), path.join(site, 'icons'), { recursive: true });
cpSync(path.join(A, 'fonts/brush.woff2'), path.join(site, 'fonts/brush.woff2'));
mkdirSync(path.join(site, 'models'));
for (const f of existsSync(path.join(A, 'models')) ? readdirSync(path.join(A, 'models')).filter(f => f.endsWith('.glb')) : [])
  put('models/' + f, gzipSync(readFileSync(path.join(A, 'models', f)), { level: 9 })); // Pages не сжимает .glb
mkdirSync(path.join(site, 'textures'));
for (const f of textures()) cpSync(path.join(A, 'textures', f), path.join(site, 'textures', f));
cpSync(path.join(A, 'audio'), path.join(site, 'audio'), { recursive: true });
put('app.js', js);
put('app.css', css);
put('.nojekyll', '');
put(
  'manifest.webmanifest',
  JSON.stringify(
    {
      id: './',
      name: 'Цветок огня',
      short_name: 'Цветок огня',
      description: 'Мастерская ханаби: собери шар и запусти его над рекой',
      lang: 'ru',
      start_url: './',
      scope: './',
      display: 'fullscreen',
      display_override: ['fullscreen', 'standalone'],
      orientation: 'any',
      background_color: '#0b0d18',
      theme_color: '#0b0d18',
      categories: ['games'],
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icons/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ),
);
const v = createHash('sha1')
  .update(js + css)
  .digest('hex')
  .slice(0, 8);
put(
  'index.html',
  html({
    head: `<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><link rel="stylesheet" href="app.css?${v}">`,
    script: `<script src="app.js?${v}"></script>`,
  }),
);
const list = d =>
  readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? list(path.join(d, e.name)) : [path.relative(site, path.join(d, e.name)).replace(/\\/g, '/')],
  );
const files = list(site).filter(f => f !== '.nojekyll' && f !== 'index.html'),
  hash = createHash('sha1');
for (const f of ['index.html', ...files]) hash.update(readFileSync(path.join(site, f)));
put(
  'sw.js',
  readFileSync(path.join(ROOT, 'tools/sw.js'), 'utf8')
    .replace('__V__', hash.digest('hex').slice(0, 10))
    .replace('__FILES__', JSON.stringify(['./', ...files])),
);
const mime = { glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', woff2: 'font/woff2' },
  inline = Object.fromEntries(
    files
      .filter(f => /^(models|textures|audio|fonts)\//.test(f))
      .map(f => [f, `data:${mime[f.split('.').pop()]};base64,${readFileSync(path.join(site, f)).toString('base64')}`]),
  );
const safe = s => s.replace(/<\/script/gi, '<\\/script');
writeFileSync(
  path.join(ROOT, 'dist/miniHanabiMaker.html'),
  html({
    head: `<style>${css}</style>`,
    script: `<script>window.__ASSETS__=${JSON.stringify(inline)}</script><script>${safe(js)}</script>`,
  }),
);
const mb = f => (statSync(f).size / 1048576).toFixed(2) + ' МБ',
  total = list(site).reduce((s, f) => s + statSync(path.join(site, f)).size, 0);
console.log(
  `сайт ${(total / 1048576).toFixed(2)} МБ (код ${mb(path.join(site, 'app.js'))}), автономная страница ${mb(path.join(ROOT, 'dist/miniHanabiMaker.html'))}`,
);

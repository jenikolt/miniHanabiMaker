// Общая сборка: TypeScript → один файл. only — список модулей, остальные заменяются пустышками (для съёмки своей части).
import esbuild from 'esbuild';
import path from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PART = {
  world: ['world/index.ts', 'createWorld'],
  workshop: ['decor/workshop.ts', 'createWorkshop'],
  town: ['decor/town.ts', 'createTown'],
  entities: ['entities/index.ts', 'createEntities'],
  fire: ['fire/index.ts', 'createFire'],
  audio: ['audio/index.ts', 'createAudio'],
  game: ['game/index.ts', 'createGame'],
};
export const textures = () => {
  try {
    return readdirSync(path.join(ROOT, 'assets/textures'))
      .filter(f => /\.(webp|png|jpg)$/.test(f))
      .sort();
  } catch {
    return [];
  }
};
/** Таблицы docs/ASSETS.md → список авторов для меню. */
const credits = () => {
  let md = '';
  try {
    md = readFileSync(path.join(ROOT, 'docs/ASSETS.md'), 'utf8');
  } catch {
    return '';
  }
  const esc = s =>
    s
      .replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
      .replace(/`/g, '')
      .replace(/\[([^\]]+)\]\((https?:[^)\s"]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  return md
    .split('\n')
    .map(l =>
      /^#+ /.test(l)
        ? `<h3>${esc(l.replace(/^#+ /, ''))}</h3>`
        : /^\|\s*[-:]/.test(l)
          ? ''
          : l.startsWith('|') && /https?:/.test(l)
            ? `<p>${l.split('|').map(c => c.trim()).filter(Boolean).map(esc).join('. ')}</p>`
            : '',
    )
    .join('');
};
export async function bundle({ minify = false, only = null } = {}) {
  const stubs = only ? Object.keys(PART).filter(k => !only.includes(k)) : [];
  const r = await esbuild.build({
    absWorkingDir: ROOT,
    entryPoints: ['src/main.ts'],
    outfile: 'dist/app.js',
    bundle: true,
    write: false,
    format: 'iife',
    target: ['es2022', 'safari16.4'],
    minify,
    sourcemap: minify ? false : 'inline',
    logLevel: 'error',
    legalComments: 'none',
    define: { __TEXTURES__: JSON.stringify(textures()), __CREDITS__: JSON.stringify(credits()) },
    loader: { '.woff2': 'dataurl', '.glsl': 'text', '.wav': 'binary' },
    plugins: [
      {
        name: 'stubs',
        setup(b) {
          b.onLoad({ filter: /src[\\/](world|decor|entities|fire|audio|game)[\\/](index|workshop|town)\.ts$/ }, a => {
            const rel = path.relative(path.join(ROOT, 'src'), a.path).replace(/\\/g, '/'),
              k = stubs.find(s => PART[s][0] === rel);
            return k ? { contents: `export const ${PART[k][1]} = () => ({});`, loader: 'ts' } : null;
          });
        },
      },
    ],
  });
  const get = e => r.outputFiles.find(f => f.path.endsWith(e))?.text ?? '';
  return { js: get('.js'), css: get('.css') };
}
export function html({ head, script }) {
  return readFileSync(path.join(ROOT, 'src/index.html'), 'utf8')
    .replace('<!--HEAD-->', () => head)
    .replace('<!--SCRIPT-->', () => script);
}

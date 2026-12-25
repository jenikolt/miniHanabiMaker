// Публикация: сборка → отдельный коммит с dist/site в ветку gh-pages. Рабочую ветку и индекс не трогает.
import { execFileSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './bundle.mjs';
process.chdir(ROOT);
execFileSync(process.execPath, ['tools/build.mjs'], { stdio: 'inherit' });
const env = { ...process.env, GIT_INDEX_FILE: '.git/index-pages' },
  git = (...a) => execFileSync('git', a, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(),
  site = 'dist/site';
const list = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? list(d + '/' + e.name) : [d + '/' + e.name]));
rmSync(env.GIT_INDEX_FILE, { force: true });
for (const f of list(site))
  git('update-index', '--add', '--cacheinfo', `100644,${git('hash-object', '-w', '--no-filters', f)},${path.posix.relative(site, f)}`);
const tree = git('write-tree');
rmSync(env.GIT_INDEX_FILE, { force: true });
let parent = [];
try {
  git('fetch', '-q', 'origin', 'gh-pages');
  parent = ['-p', git('rev-parse', 'FETCH_HEAD')];
} catch {
  /* первая публикация */
}
const c = git('commit-tree', tree, ...parent, '-m', `Публикация ${git('rev-parse', '--short', 'HEAD')}`);
git('push', 'origin', `${c}:refs/heads/gh-pages`);
console.log('gh-pages →', c.slice(0, 8));

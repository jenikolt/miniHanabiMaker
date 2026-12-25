// Исходники звука → qa/tmp/audio. Источники и лицензии — sources.json, описание — docs/ASSETS.md.
// node tools/audio/fetch.mjs            — скачать всё, чего нет на диске
// node tools/audio/fetch.mjs 12345:имя … — подобрать новую запись Freesound: лицензия проверяется на
// её странице, CC0 записывается в sources.json
// Freesound отдаёт предпросмотр (mp3 128 кбит/с) без входа и ключей.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, SRC, TMP } from './lib.mjs';
const FILE = path.join(ROOT, 'tools/audio/sources.json'),
  db = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {},
  UA = { headers: { 'User-Agent': 'Mozilla/5.0 (game asset fetch)' } },
  add = process.argv.slice(2).map(a => a.split(':'));
async function get(u) {
  for (let i = 0; ; i++)
    try {
      const r = await fetch(u, UA);
      if (!r.ok) throw new Error(r.status + ' ' + u);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i > 2) throw e;
      await new Promise(r => setTimeout(r, 1500));
    }
}
const text = s =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
async function look([id, name]) {
  const page = (await get(`https://freesound.org/s/${id}/`)).toString(),
    lic = [...new Set([...page.matchAll(/creativecommons\.org\/(publicdomain\/zero|licenses\/[a-z-]+)\/[\d.]+/g)].map(m => m[1]))],
    uid = page.match(new RegExp(`previews/\\d+/${id}_(\\d+)-`))?.[1],
    author = page.match(new RegExp(`/people/([^/"]+)/sounds/${id}`))?.[1],
    title = page.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
  if (lic.length !== 1 || lic[0] !== 'publicdomain/zero' || !uid) return console.log('ПРОПУЩЕНО', id, name, lic, uid);
  db[name] = {
    id: +id,
    uid: +uid,
    author: decodeURIComponent(author ?? '?'),
    title: text(title).replace(/^Freesound - | by [^ ].*$/g, ''),
    license: 'CC0 1.0',
  };
  jobs.push([path.join(SRC, name + '.mp3'), `https://cdn.freesound.org/previews/${Math.floor(id / 1000)}/${id}_${uid}-hq.mp3`]);
}
const jobs = [];
async function pool(list, fn, n = 4) {
  const q = [...list];
  await Promise.all(
    Array.from({ length: n }, async () => {
      for (let j; (j = q.shift());)
        await fn(j).catch(e => {
          console.log('НЕ СКАЧАНО', String(j), e.message);
          process.exitCode = 1;
        });
    }),
  );
}
if (add.length) {
  await pool(add, look);
  // файл мог измениться, пока шла проверка: дописываем к свежему
  const now = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};
  for (const [, n] of add) if (db[n]) now[n] = db[n];
  writeFileSync(FILE, JSON.stringify(Object.fromEntries(Object.entries(now).sort()), null, 1) + '\n');
} else {
  for (const [n, s] of Object.entries(db))
    jobs.push([path.join(SRC, n + '.mp3'), `https://cdn.freesound.org/previews/${Math.floor(s.id / 1000)}/${s.id}_${s.uid}-hq.mp3`]);
  // ноты инструментов: VCSL, CC0
  const { NOTES } = await import('./samples.mjs');
  for (const p of NOTES)
    jobs.push([
      path.join(TMP, 'vcsl', path.basename(p)),
      'https://raw.githubusercontent.com/sgossner/VCSL/master/' + p.split('/').map(encodeURIComponent).join('/'),
    ]);
}
let n = 0;
await pool(jobs, async ([f, u]) => {
  if (existsSync(f)) return;
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, await get(u));
  n++;
});
console.log('скачано файлов:', n);

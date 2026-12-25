// Раздел «Звук» в docs/ASSETS.md из sources.json и скриптов сборки: node tools/audio/credits.mjs. Пишет только между своими метками.
// Из таблиц с https-ссылками tools/bundle.mjs собирает титры игры.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';
const read = f => readFileSync(path.join(ROOT, f), 'utf8'),
  src = JSON.parse(read('tools/audio/sources.json')),
  sets = read('tools/audio/sets.mjs'),
  loops = read('tools/audio/loops.mjs'),
  cut = sets.indexOf('export const PLACE'),
  music = read('tools/audio/music.mjs'),
  code = { craft: sets.slice(0, cut), place: sets.slice(cut), fire: read('tools/audio/fire.mjs'), show: read('tools/audio/notes.mjs') };
for (const m of loops.matchAll(/^ {2}(\w+): \{(?: .*\},$|\n[\s\S]*?^ {2}\},$)/gm)) code[m[1]] = m[0];
for (const n of ['day', 'evening', 'show']) {
  const a = music.indexOf(`if (want('${n}'))`);
  code[n] = (code[n] ?? '') + music.slice(a, music.indexOf('\n}\n', a));
}
const rows = Object.entries(src).flatMap(([n, s]) => {
  const where = Object.keys(code).filter(k => code[k].includes(`'${n}'`));
  if (!where.length) return [];
  const title = s.title.replace(/[|\n]/g, '/');
  return `| ${where.map(w => '`' + w + '`').join(', ')} | ${title} | [${s.id}](https://freesound.org/s/${s.id}/) | ${s.author} | ${s.license} |`;
});
const text = `# Звук
Все файлы — \`assets/audio/*.mp3\`, моно. Записи, а не синтез. Лицензия каждой записи Freesound проверена на её странице при скачивании: все CC0, подпись не обязательна, но авторы названы.

## Музыка, ноты и голоса
| Файлы | Что | Источник | Автор | Лицензия |
|---|---|---|---|---|
| \`day\`, \`show\`, \`craft\` (мотивы) | ноты цитры даньчань, барабанов, колокольчиков, агого | [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios и участники | CC0 1.0 |
| \`place\` (выкрики «тама-я», «каги-я») | синтез речи, голоса придуманы по описанию | [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) | Qwen | Apache 2.0 |

Партии \`day\` и \`show\` собраны для игры скриптом \`music.mjs\`: день — живая импровизация сякухати, фразы переставлены, ответы цитры сочинены в ладу мияко-буси; финал сочинён по сетке \`src/audio/show-map.ts\`. Флейта финала — та же сякухати, прочитанная быстрее. \`evening\` — кусок записи праздничного оркестра по кругу.

Чистый синтез: звон тишины на барже (\`ring\`), отзвук комнаты (считается в игре).

## Записи Freesound
Изменения у всех: вырезаны куски, частотная правка, выровнена громкость, часть сложена слоями. Точные места — \`tools/audio/{sets,fire,loops,music,notes}.mjs\`.

| Файлы | Название | Freesound | Автор | Лицензия |
|---|---|---|---|---|
${rows.join('\n')}

## Сборка звука
\`node tools/audio/fetch.mjs\` — скачать исходники в \`qa/tmp/audio\`; \`shout.py\` — выкрики (нужны модель и окружение Python с \`qwen-tts\`); \`music.mjs --stings\` → \`sfx.mjs\` → \`music.mjs\`. Проверка сведения без колонок: \`node tools/audio/rig.mjs views\`. Нужен ffmpeg.`,
  A = '<!-- звук: начало -->',
  B = '<!-- звук: конец -->',
  f = path.join(ROOT, 'docs/ASSETS.md'),
  old = readFileSync(f, 'utf8'),
  i = old.indexOf(A),
  j = old.indexOf(B);
if (i < 0 || j < i) throw new Error('в docs/ASSETS.md нет меток раздела «звук»');
writeFileSync(f, old.slice(0, i) + `${A}\n${text}\n${B}` + old.slice(j + B.length));
console.log('строк:', rows.length);

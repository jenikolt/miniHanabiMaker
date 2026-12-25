// Проверка GLB-наборов: node tools/blender/check.mjs [devices people workshop town] [--md]
// Состав, узлы и размеры — из docs/CONTRACT.md, имена материалов — из src/core/types.ts. --md печатает таблицу для docs/MODELS.md.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const args = process.argv.slice(2),
  md = args.includes('--md'),
  packs = args.filter(a => !a.startsWith('--'));
const skip = JSON.parse(read('tools/blender/skip.json')); // не входят в набор: игра их не использует
const code = readdirSync(path.join(ROOT, 'src'), { recursive: true }).filter(f => f.endsWith('.ts')).map(f => read('src/' + f)).join('\n');
const names = s => [...s.matchAll(/'(\w+)'/g)].map(m => m[1]);
const mats = new Set(names(read('src/core/types.ts').split('export type MatName')[1].split(';')[0]));
const section = read('docs/CONTRACT.md').split('## Модели Blender')[1];
let bad = 0;
const err = s => {
  bad++;
  console.log('  ✗ ' + s);
};

/** Модели набора из строки контракта: имя → размер (если дан Ш×В×Г) и дочерние узлы. */
function wanted(pack) {
  const line = section.split('\n').find(l => l.startsWith(`**${pack}**`)).replace(/^\*\*\w+\*\*[^:]*: /, ''),
    out = new Map();
  let last = '',
    listing = false; // «узлы `a`, `b`» — запятые внутри перечня узлов
  for (const [, part, end] of (line + ' ').matchAll(/(.+?)([;,.]) (?![^()]*\))|$/g)) {
    if (!part) break;
    const solo = listing && part.match(/^`(\w+)`$/)?.[1];
    listing = end === ',' && (listing || /узлы[^)]*$/.test(part));
    if (solo) {
      out.get(last)?.kids.push(solo);
      continue;
    }
    const range = part.match(/^`(\w+)_([a-z])\.\.\w+_([a-z])`/);
    const heads = range
      ? Array.from({ length: range[3].charCodeAt(0) - range[2].charCodeAt(0) + 1 }, (_, i) => `${range[1]}_${String.fromCharCode(range[2].charCodeAt(0) + i)}`)
      : [part.match(/^`(\w+)`/)?.[1]].filter(Boolean);
    const size = part.match(/ ([\d.]+)×([\d.]+)×([\d.]+)/)?.slice(1).map(Number) ?? null;
    let kids = [];
    if (/узел|узл/.test(part)) kids = [...part.slice(part.search(/узел|узл/)).matchAll(/`(\w+)`/g)].map(m => m[1]);
    if (/`n1\.\.n4`/.test(part)) kids = ['n1', 'n2', 'n3', 'n4'];
    if (/\(`brush`\)/.test(part)) kids = ['brush'];
    for (const h of heads) if (!mats.has(h)) out.set((last = h), { size, kids: kids.filter(k => !mats.has(k)) });
  }
  return out;
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const turn = (v, [x, y, z, w]) => {
  const a = cross([x, y, z], v).map((c, i) => c + w * v[i]),
    b = cross([x, y, z], a);
  return v.map((c, i) => c + 2 * b[i]);
};
const mul = (a, b) => {
  const c = cross(a, b);
  return [...[0, 1, 2].map(i => a[3] * b[i] + b[3] * a[i] + c[i]), a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
};

for (const pack of packs.length ? packs : ['devices', 'people', 'workshop', 'town']) {
  const f = path.join(ROOT, 'assets/models', pack + '.glb'),
    want = wanted(pack);
  if (!existsSync(f)) {
    err('нет файла ' + f);
    continue;
  }
  const b = readFileSync(f),
    jl = b.readUInt32LE(12),
    J = JSON.parse(b.subarray(20, 20 + jl).toString('utf8')),
    bin = b.subarray(28 + jl);
  const roots = J.scenes[0].nodes.map(i => J.nodes[i]);
  let total = 0;
  console.log(`${pack}: ${(statSync(f).size / 1e6).toFixed(2)} МБ, в сборке (gzip) ${(gzipSync(b).length / 1e6).toFixed(2)} МБ, моделей ${roots.length}`);
  if (statSync(f).size > 3e6) err('больше 3 МБ');
  if (J.cameras || J.animations || J.images || J.extensions) err('лишнее: камеры/анимации/картинки/расширения');
  J.materials.forEach(m => mats.has(m.name) || err('чужой материал ' + m.name));
  const off = new Set(skip[pack] ?? []);
  want.forEach((_, n) => off.has(n) || roots.some(r => r.name === n) || err('нет модели ' + n));
  for (const n of off) {
    if (roots.some(r => r.name === n)) err('исключена, но лежит в наборе: ' + n);
    if (new RegExp(`['"\`]${n}['"\`]`).test(code)) err('исключена, но нужна коду: ' + n);
  }
  const at = (i, k) => {
    const a = J.accessors[i],
      v = J.bufferViews[a.bufferView],
      o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    if (a.type === 'SCALAR') return a.componentType === 5123 ? bin.readUInt16LE(o + k * 2) : bin.readUInt32LE(o + k * 4);
    return [0, 4, 8].map(d => bin.readFloatLE(o + k * 12 + d));
  };
  for (const r of roots) {
    const w = want.get(r.name) ?? (section.includes('`' + r.name + '`') || err('нет в контракте: ' + r.name), { size: null, kids: [] });
    if (r.translation || r.rotation || r.scale) err(r.name + ': корень смещён');
    const lo = [9e9, 9e9, 9e9],
      hi = [-9e9, -9e9, -9e9],
      kids = [];
    let tri = 0,
      wrong = 0;
    const walk = (n, o, q0) => {
      const t = turn(n.translation ?? [0, 0, 0], q0).map((v, i) => v + o[i]),
        q = n.rotation ? mul(q0, n.rotation) : q0;
      kids.push([n.name, t]);
      for (const p of n.mesh !== undefined ? J.meshes[n.mesh].primitives : []) {
        const a = p.attributes,
          pos = J.accessors[a.POSITION],
          count = J.accessors[p.indices].count;
        if (a.NORMAL === undefined || a.TEXCOORD_0 === undefined) err(r.name + ': нет нормалей или UV');
        tri += count / 3;
        for (let k = 0; k < count; k += 3) {
          const [i, j, l] = [0, 1, 2].map(d => at(p.indices, k + d)),
            P = [i, j, l].map(d => at(a.POSITION, d)),
            e = P.map(v => v.map((c, d) => c - P[0][d])),
            n = cross(e[1], e[2]),
            s = [i, j, l].map(d => at(a.NORMAL, d)).reduce((q, v) => q + v[0] * n[0] + v[1] * n[1] + v[2] * n[2], 0);
          if (s < 0) wrong++;
        }
        for (let k = 0; k < 8; k++) {
          const c = turn([0, 1, 2].map(i => (k >> i) & 1 ? pos.max[i] : pos.min[i]), q);
          for (let i = 0; i < 3; i++) {
            lo[i] = Math.min(lo[i], c[i] + t[i]);
            hi[i] = Math.max(hi[i], c[i] + t[i]);
          }
        }
      }
      (n.children ?? []).forEach(c => walk(J.nodes[c], t, q));
    };
    walk(r, [0, 0, 0], [0, 0, 0, 1]);
    total += tri;
    const s = [hi[0] - lo[0], hi[1], hi[2] - lo[2]];
    for (const k of w.kids) kids.some(n => n[0] === k) || err(`${r.name}: нет узла ${k}`);
    if (wrong > tri * 0.08) err(`${r.name}: граней против нормали ${wrong} из ${tri}`);
    w.size?.forEach((v, i) => Math.abs(v - s[i]) > Math.max(0.05, v * 0.15) && err(`${r.name}: габарит ${'ШВГ'[i]} ${s[i].toFixed(2)} вместо ${v}`));
    if (lo[1] < -0.05 || lo[1] > 0.05) err(`${r.name}: низ y=${lo[1].toFixed(2)}`);
    if (md) {
      const list = kids.slice(1).map(([n, t]) => `\`${n}\` (${t.map(v => +v.toFixed(3)).join(', ')})`);
      console.log(`| \`${r.name}\` | ${s.map(v => v.toFixed(2)).join('×')} | ${tri} | ${list.join('; ') || '—'} |`);
    }
  }
  console.log(`  треугольников ${total}`);
}
console.log(bad ? `ошибок: ${bad}` : 'всё верно');
process.exitCode = bad ? 1 : 0;

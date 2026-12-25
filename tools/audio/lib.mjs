// Общее для сборки звука: чтение кусков через ffmpeg, выравнивание громкости, петли, mp3 с меткой начала.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  TMP = path.join(ROOT, 'qa/tmp/audio'),
  SRC = path.join(TMP, 'src'),
  OUT = path.join(ROOT, 'assets/audio'),
  /** Метка — щелчок в начале каждого файла: по нему игра узнаёт задержку mp3 у своего декодера. */
  MARK = 0.1,
  /** С этого места идёт содержимое. */
  LEAD = 0.3;
const ff = (args, input) => {
  try {
    return execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...args], {
      maxBuffer: 1 << 30,
      stdio: ['pipe', 'pipe', 'pipe'],
      ...(input === undefined ? {} : { input }),
    });
  } catch (e) {
    throw new Error('ffmpeg: ' + String(e.stderr).slice(0, 400));
  }
};
const floats = b => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
const bytes = x => Buffer.from(x.buffer, x.byteOffset, x.byteLength);
/** Исходник по короткому имени (qa/tmp/audio/src/<имя>.mp3) или полному пути. */
export const source = f => (existsSync(f) ? f : path.join(SRC, f + '.mp3'));
/** Кусок записи: моно, sr, с фильтрами ffmpeg. Фильтр разогревается на секунде до начала. */
export function load(file, from = 0, to = 1e4, sr = 44100, af = '') {
  const pre = Math.min(1, from),
    x = floats(
      ff([
        '-ss',
        String(from - pre),
        '-t',
        String(to - from + pre + (af ? 0.5 : 0)),
        '-i',
        source(file),
        '-ac',
        '1',
        '-ar',
        String(sr),
        ...(af ? ['-af', af] : []),
        '-f',
        'f32le',
        '-',
      ]),
    ),
    a = Math.round(pre * sr);
  return x.slice(a, Math.min(x.length, a + Math.round((to - from) * sr)));
}
/** Прогнать готовый сигнал через фильтры ffmpeg. extra — дополнительные входы. */
export const filter = (x, sr, af) =>
  floats(
    ff(['-f', 'f32le', '-ar', String(sr), '-ac', '1', '-i', '-', '-af', af, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], bytes(x)),
  );
export const rms = x => {
  let s = 0;
  for (const v of x) s += v * v;
  return Math.sqrt(s / Math.max(1, x.length));
};
export const peak = x => {
  let p = 0;
  for (const v of x) p = Math.max(p, Math.abs(v));
  return p;
};
export const dB = d => 10 ** (d / 20);
/** Самое громкое окно win секунд. */
export function loudest(x, sr, win = 0.1) {
  const n = Math.min(x.length, Math.round(win * sr)),
    h = Math.max(1, n >> 1);
  let m = 0;
  for (let i = 0; i + n <= x.length; i += h) m = Math.max(m, rms(x.subarray(i, i + n)));
  return m || rms(x);
}
export const scale = (x, k) => x.map(v => v * k);
/** Громкость по самому громкому окну; пики мягко срезает выше −1.5 дБ. */
export function level(x, sr, db = -20, win = 0.1) {
  const k = dB(db) / (loudest(x, sr, win) || 1),
    c = 0.84;
  return x.map(v => {
    v *= k;
    const a = Math.abs(v);
    return a <= 0.6 ? v : Math.sign(v) * (0.6 + (c - 0.6) * Math.tanh((a - 0.6) / (c - 0.6)));
  });
}
export const edges = (x, sr, fi = 0.004, fo = 0.06) =>
  x.map((v, i) => v * Math.min(1, i / (fi * sr)) * Math.min(1, (x.length - 1 - i) / (fo * sr)) ** 1.5);
/** Сложить слои [{x, at, g}]. */
export function mix(layers, sr, dur) {
  const n = dur ? Math.round(dur * sr) : Math.max(...layers.map(l => Math.round((l.at ?? 0) * sr) + l.x.length)),
    y = new Float32Array(n);
  for (const { x, at = 0, g = 1 } of layers) {
    const o = Math.round(at * sr);
    for (let i = Math.max(0, -o); i < x.length && i + o < n; i++) y[i + o] += x[i] * g;
  }
  return y;
}
/** Повторить звук с перекрытием, чтобы хватило на dur секунд. */
export function fill(x, sr, dur, fade = 0.5) {
  const n = Math.round(dur * sr),
    f = Math.min(x.length >> 2, Math.round(fade * sr)),
    y = new Float32Array(n),
    step = x.length - f;
  for (let o = 0; o < n; o += step)
    for (let i = 0; i < x.length && o + i < n; i++) {
      const a = o && i < f ? Math.sin((Math.PI / 2) * (i / f)) : 1,
        b = i >= step ? Math.cos((Math.PI / 2) * ((i - step) / f)) : 1;
      y[o + i] += x[i] * a * b;
    }
  return y;
}
/** Выравнивает медленную громкость: иначе повтор петли слышен как ритм. */
export function flatten(x, sr, k = 0.6) {
  const h = Math.round(sr * 0.1),
    raw = Array.from({ length: Math.ceil(x.length / h) }, (_, i) => rms(x.subarray(i * h, (i + 1) * h))),
    env = raw.map((_, i) => raw.slice(Math.max(0, i - 4), i + 5).reduce((s, v, _i, a) => s + v / a.length, 0)),
    m = rms(raw);
  return x.map((v, i) => {
    const p = i / h - 0.5,
      a = Math.max(0, Math.floor(p)),
      b = Math.min(env.length - 1, a + 1),
      e = env[a] + (env[b] - env[a]) * Math.min(1, Math.max(0, p - a));
    return v * (m / (e || m)) ** k;
  });
}
/** Петля ровно L секунд: продолжение конца вплетено в начало; место шва — где волны похожи больше всего. */
export function seamless(x, sr, L) {
  const n = Math.round(L * sr),
    f = Math.round(sr * Math.min(1, L * 0.15));
  if (x.length < n + f) throw new Error(`окно ${(x.length / sr).toFixed(1)} с короче петли ${L} с`);
  let best = -2,
    s0 = 0;
  const hop = Math.max(1, Math.round(sr / 200));
  for (let s = 0; s + n + f <= x.length; s += hop) {
    let c = 0,
      a = 1e-12,
      b = 1e-12;
    for (let i = 0; i < f; i += 7) {
      c += x[s + i] * x[s + n + i];
      a += x[s + i] ** 2;
      b += x[s + n + i] ** 2;
    }
    c /= Math.sqrt(a * b);
    if (c > best) ((best = c), (s0 = s));
  }
  const y = x.slice(s0, s0 + n);
  for (let i = 0; i < f; i++) {
    const a = Math.sin((Math.PI / 2) * (i / f)),
      b = Math.cos((Math.PI / 2) * (i / f));
    y[i] = (x[s0 + i] * a + x[s0 + n + i] * b) / Math.sqrt(1 + 2 * a * b * Math.max(0, best));
  }
  return y;
}
/** Реверберация при сборке: затухающий шум. dry = 0 — один отзвук. */
export function reverb(x, sr, len = 1.2, wet = 0.3, lp = 2500, seed = 7, dry = 1) {
  const n = Math.round(len * sr),
    ir = new Float32Array(n);
  let q = seed,
    y = 0;
  const k = 1 - Math.exp((-2 * Math.PI * lp) / sr);
  for (let i = 0; i < n; i++) {
    q = (q * 16807) % 2147483647;
    y += k * ((q / 2147483647) * 2 - 1 - y);
    ir[i] = y * Math.exp((-6.9 * i) / n) * Math.min(1, i / (0.008 * sr));
  }
  const e = Math.sqrt(ir.reduce((s, v) => s + v * v, 0));
  const out = new Float32Array(x.length + n);
  // свёртка блоками через БПФ
  let N = 1;
  while (N < n * 2) N <<= 1;
  const B = N - n + 1,
    hr = new Float64Array(N),
    hi = new Float64Array(N);
  hr.set(ir);
  fft(hr, hi);
  for (let o = 0; o < x.length; o += B) {
    const r = new Float64Array(N),
      m = new Float64Array(N);
    r.set(x.subarray(o, o + B));
    fft(r, m);
    for (let i = 0; i < N; i++) {
      const a = r[i] * hr[i] - m[i] * hi[i];
      m[i] = -(r[i] * hi[i] + m[i] * hr[i]);
      r[i] = a;
    }
    fft(r, m);
    for (let i = 0; i < N && o + i < out.length; i++) out[o + i] += ((r[i] / N) * wet) / e;
  }
  for (let i = 0; i < x.length; i++) out[i] += x[i] * dry;
  return out;
}
function fft(r, m) {
  const n = r.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [r[i], r[j]] = [r[j], r[i]];
      [m[i], m[j]] = [m[j], m[i]];
    }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const h = l >> 1,
      w = (-2 * Math.PI) / l;
    for (let k = 0; k < h; k++) {
      const c = Math.cos(w * k),
        s = Math.sin(w * k);
      for (let i = k; i < n; i += l) {
        const a = r[i + h] * c - m[i + h] * s,
          b = r[i + h] * s + m[i + h] * c;
        r[i + h] = r[i] - a;
        m[i + h] = m[i] - b;
        r[i] += a;
        m[i] += b;
      }
    }
  }
}
/** Записать mp3: тишина, метка, содержимое с LEAD. */
export function encode(name, x, sr, kbps) {
  const lead = Math.round(LEAD * sr),
    y = new Float32Array(lead + x.length + Math.round(0.1 * sr)),
    w = Math.round(sr * 0.0006);
  for (let i = -w; i <= w; i++) y[Math.round(MARK * sr) + i] = 0.8 * Math.cos((Math.PI / 2) * (i / (w + 1)));
  y.set(x, lead);
  mkdirSync(OUT, { recursive: true });
  const f = path.join(OUT, name + '.mp3');
  ff(
    [
      '-f',
      'f32le',
      '-ar',
      String(sr),
      '-ac',
      '1',
      '-i',
      '-',
      '-c:a',
      'libmp3lame',
      '-b:a',
      kbps + 'k',
      '-map_metadata',
      '-1',
      '-id3v2_version',
      '0',
      f,
    ],
    bytes(y),
  );
  const kb = statSync(f).size / 1024;
  console.log(
    name.padEnd(12),
    `${(x.length / sr).toFixed(1)} с`,
    `${sr} Гц ${kbps} кбит/с`,
    `${kb.toFixed(0)} КБ`,
    `пик ${(20 * Math.log10(peak(x))).toFixed(1)} дБ`,
  );
  return kb;
}
/** Петля в файле: с обеих сторон продолжена по кругу, поэтому любой вырез длиной L бесшовен при любой задержке декодера. */
export function encodeLoop(name, x, sr, kbps) {
  const pad = Math.round(0.15 * sr),
    y = new Float32Array(x.length + pad * 2);
  for (let i = 0; i < y.length; i++) y[i] = x[(((i - pad) % x.length) + x.length) % x.length];
  encode(name, y, sr, kbps);
  return { at: 0.15, len: x.length / sr };
}
/** Случайные числа с зерном: сборка повторяется точь-в-точь. */
export const seeded = q => () => ((q = (q * 16807) % 2147483647) / 2147483647);
/** Прочитать запись с другой скоростью: k(t) — во сколько раз быстрее в секунду t итога. Высота меняется вместе с длиной. */
export function speed(x, sr, k, dur = 1e9) {
  const out = [];
  for (let p = 0, i = 0; p < x.length - 3 && i < dur * sr; i++) {
    const a = Math.floor(p),
      f = p - a,
      y0 = x[Math.max(0, a - 1)],
      y1 = x[a],
      y2 = x[a + 1],
      y3 = x[a + 2];
    out.push(y1 + 0.5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))));
    p += typeof k === 'number' ? k : k(i / sr);
  }
  return Float32Array.from(out);
}
/** Место самого резкого нарастания, секунды: чтобы удар начинался сразу. */
export function onset(x, sr, share = 0.25) {
  const p = peak(x) * share;
  let i = 0;
  while (i < x.length && Math.abs(x[i]) < p) i++;
  return Math.max(0, i / sr - 0.002);
}

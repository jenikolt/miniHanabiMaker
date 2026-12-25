// Инструменты для партий music.mjs: ноты из записей, перестроенные скоростью чтения. Высоты — MIDI, доли — секунды.
import path from 'node:path';
import { dB, edges, level, load, loudest, mix, onset, scale, seeded, speed, TMP } from './lib.mjs';
import { ZITHER } from './samples.mjs';
export const SR = 32000;
const cache = new Map(),
  once = (k, f) => cache.get(k) ?? (cache.set(k, f()), cache.get(k)),
  vcsl = f => path.join(TMP, 'vcsl', f + '.wav'),
  rnd = seeded(1955);
/** Удар от самого начала: тишина до атаки срезана, громкость приведена к −14 дБ. */
const hit = (f, sec, af = '') =>
  once(`${f}${sec}${af}`, () => {
    const x = load(f, 0, sec + 0.4, SR, af);
    return level(
      edges(x.slice(Math.round(onset(x, SR, 0.15) * SR), Math.round((onset(x, SR, 0.15) + sec) * SR)), SR, 0.001, sec * 0.5),
      SR,
      -14,
      0.05,
    );
  });
/** Кото: m — звучащая высота, v — сила 0..1, o.trem — тремоло, o.push — прижать струну, на сколько полутонов. */
export function koto(m, v = 0.6, sec = 4, o = {}) {
  // запись в библиотеке звучит октавой выше имени
  const src = +Object.keys(ZITHER).reduce((a, b) => (Math.abs(+b + 12 - m) < Math.abs(+a + 12 - m) ? b : a)),
    name = ZITHER[src],
    kind = o.trem ? 'Trem_1' : o.vib ? 'vib_mf_1' : v > 0.55 ? 'f_1' : 'mf_1',
    x = hit(
      vcsl(`${name === 'B2' && kind === 'mf_1' ? 'b2' : name}_${kind}`),
      5.5,
      `highpass=f=70,lowpass=f=${Math.round(3500 + 7000 * v)}`,
    ),
    k = 2 ** ((m - src - 12) / 12),
    y = speed(x, SR, o.push ? t => k * 2 ** ((o.push / 12) * Math.max(0, Math.min(1, (t - 0.25) / 0.3))) : k, sec);
  return scale(edges(y, SR, 0.001, Math.min(1.2, sec * 0.5)), 0.25 + 0.75 * v);
}
/** Длинные ноты сякухати: откуда брать, какая высота (MIDI с центами). */
const PIPE = [
  [73.18, 33.45, 38.6],
  [77.18, 39.65, 44.6],
  [78.02, 45.85, 50.6],
  [80.09, 51.95, 56.6],
  [83.12, 65.75, 70.6],
];
/** Флейта синобуэ: сякухати, прочитанная быстрее. Ниже трети октавы запись не разгоняется — тембр остался бы сякухати. */
export function fue(m, sec, v = 0.8, from = 0) {
  const s = [...PIPE].reverse().find(p => m - p[0] >= 4.5) ?? PIPE[0],
    x = once('fue' + s[0], () => level(load('shaku12', s[1], s[2], SR, 'highpass=f=350,equalizer=f=3000:t=q:w=1:g=3'), SR, -17, 1)),
    k = 2 ** ((m - s[0]) / 12),
    a = Math.round((from ? 0.35 : 0) * SR),
    // подъезд снизу или от прошлой ноты и живая дрожь к концу
    y = speed(
      x.subarray(a),
      SR,
      t => k * 2 ** (((from ? from - m : -0.6) * Math.exp(-t / 0.028)) / 12 + (Math.sin(t * 34) * 0.018 * Math.min(1, t / 0.7)) / 1.2),
      sec,
    );
  return scale(edges(y, SR, 0.012, Math.min(0.09, sec * 0.3)), v);
}
/** Большой барабан: низ оркестрового, тело тома, щелчок палки — на телефоне слышны два последних. */
export function odaiko(w = 2, tail = 3.2) {
  const f = ['mp1', 'mf1', 'f', 'ff'][w],
    tom = ['v2_rr1', 'v3_rr1', 'v4_rr1', 'v4_rr2'][w];
  return once('o' + w + tail, () => {
    const low = hit(vcsl('bassdrum_hit_' + f), tail, 'highpass=f=30,lowpass=f=420'),
      body = speed(hit(vcsl(`TomH_HitS_${tom}_Mid`), 1.6, 'highpass=f=50,lowpass=f=2600'), SR, 0.74),
      stick = hit(vcsl('wood_click_mp'), 0.2, 'lowpass=f=1800');
    return mix(
      [
        { x: speed(low, SR, 1.32), g: 1 },
        { x: body, g: 0.95 },
        { x: stick, g: 0.1 + 0.07 * w },
      ],
      SR,
    );
  });
}
/** Средний барабан надайко: ровный рисунок и дроби. */
export const nagado = (v, alt = 0) =>
  scale(
    speed(
      hit(vcsl(`TomH_HitS_${v > 0.75 ? 'v4' : v > 0.4 ? 'v3' : 'v2'}_rr${alt + 1}_Mid`), 0.9, 'highpass=f=60,lowpass=f=4200'),
      SR,
      1.02 + alt * 0.03,
    ),
    v,
  );
/** Малый барабан симэдайко из записи праздничного оркестра. */
export const shime = (v, alt = 0) =>
  scale(speed(hit2('festDrums', [18.82, 17.5][alt], 0.24, 'highpass=f=240,lowpass=f=9000'), SR, 1.22 + rnd() * 0.02), v);
const hit2 = (f, at, sec, af) =>
  once(f + at, () => {
    const x = load(f, at, at + sec + 0.15, SR, af),
      o = Math.round(onset(x, SR, 0.3) * SR);
    return level(edges(x.slice(o, o + Math.round(sec * SR)), SR, 0.001, sec * 0.7), SR, -14, 0.03);
  });
/** Медный канэ: открытый звон и приглушённый край. */
export const kane = (v, open = false) =>
  scale(speed(hit(vcsl(open ? 'agogoBell3_f_1' : 'agogoBell2_mf_1'), open ? 0.9 : 0.22, 'highpass=f=500'), SR, open ? 2.02 : 2.2), v * 0.6);
export const clap = v => scale(hit(vcsl('claves_mf'), 0.4), v);
export const bell = (m, v) => scale(speed(hit(vcsl('HB_3'), 2.2, 'highpass=f=300'), SR, 2 ** ((m - 75.69) / 12)), v);
export { dB, loudest };

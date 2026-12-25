// План города: где стоит каждый дом. Числа одни для архитектора (дома) и декоратора улиц (трубы, антенны, коты на крышах).
import { HILL } from '../core/layout';
import { TEMPLE, groundY, seeded, slope } from './ground';

export type RoofKind = 'gable' | 'hip' | 'irimoya';
export interface House {
  x: number;
  z: number;
  /** Поворот вокруг Y; лицо дома — местная +Z, конёк — вдоль местной X. */
  yaw: number;
  /** Ширина вдоль конька и глубина стен. */
  w: number;
  d: number;
  floors: 1 | 2;
  roof: RoofKind;
  /** Высоты в мире: пол, карниз (низ ската), конёк. */
  y: number;
  eaveY: number;
  ridgeY: number;
  /** Вынос карниза за стену и подъём ската (тангенс). */
  over: number;
  pitch: number;
  /** 0 — далёкий силуэт, 1 — средний, 2 — подробный. */
  detail: 0 | 1 | 2;
  /** Лицевой ряд улицы (к реке). */
  street: boolean;
  /** Амбар-кура: белые толстые стены, малые окна. */
  kura: boolean;
  /** Доля освещённых окон. */
  lit: number;
  seed: number;
}

/** Высота холма заметна — домов нет. */
const steep = (x: number, z: number) => {
  const [a, b] = slope(x, z, 3);
  return Math.hypot(a, b) > (x < 30 ? 0.52 : 0.3) || (Math.hypot(x - HILL.x, z - HILL.z) < 46 && groundY(x, z) > 9);
};
let cache: House[] | null = null;
export function houses(): House[] {
  if (cache) return cache;
  const r = seeded(1955),
    out: House[] = [],
    row = (z0: number, x0: number, x1: number, o: { yaw: number; street?: boolean; bend?: number; skip?: number }) => {
      let x = x0,
        n = 0;
      while (x < x1 - 5) {
        const kura = !o.street && r() < 0.09,
          w = kura ? 4.6 + r() * 0.8 : 6 + r() * (o.street ? 2.6 : 3.4),
          d = kura ? 6 : 5.4 + r() * 1.2,
          cx = x + w / 2,
          bend = (q: number) => (o.bend ?? 0) * Math.sin(q * 0.031 + z0 * 0.4),
          z = z0 + bend(cx) + (o.street ? 0 : (r() - 0.5) * 1.6);
        x += w + (++n % 4 === 0 ? 2.6 : 0.75) + (o.street ? 0 : r() * 1.6);
        const temple = Math.hypot(cx - TEMPLE.x, z - TEMPLE.z) < TEMPLE.r + 10,
          skip = r() < (o.skip ?? 0);
        if (temple || skip || steep(cx, z)) continue;
        const floors = (kura || r() < (o.street ? 0.6 : 0.42) ? 2 : 1) as 1 | 2,
          roll = r(),
          roof: RoofKind = kura || roll < 0.52 ? 'gable' : roll < 0.75 ? 'hip' : 'irimoya',
          yaw = o.yaw - Math.atan(((bend(cx + 1) - bend(cx - 1)) / 2) * 1) + (r() - 0.5) * (o.street ? 0.02 : 0.1),
          turn = !o.street && !kura && r() < 0.18 ? Math.PI / 2 : 0, // щипцом к переулку
          y = Math.max(groundY(cx - w / 2, z), groundY(cx + w / 2, z), groundY(cx, z)) + 0.32,
          over = kura ? 0.45 : 0.75 + r() * 0.2,
          pitch = 0.46 + r() * 0.12,
          eaveY = y + (floors === 2 ? 5.0 : 2.75) + r() * 0.35 - over * pitch,
          run = (d + over * 2) / 2,
          near = z > 12 && z < 70 && cx > -80 && cx < 22;
        out.push({
          ...{
            x: cx,
            z,
            yaw: yaw + turn,
            w: turn ? d + 1 : w,
            d: turn ? w - 1 : d,
            floors,
            roof: turn ? 'gable' : roof,
            y,
            over,
            pitch,
            eaveY,
          },
          ridgeY: eaveY + (turn ? (w - 1 + over * 2) / 2 : run) * pitch,
          detail: near || o.street ? 2 : z < 90 ? 1 : 0,
          street: !!o.street,
          kura,
          lit: 0.3 + r() * 0.55,
          seed: 1 + Math.floor(r() * 1e6),
        });
      }
    };
  // первая линия — лицом к реке; западная часть стоит за лотками праздника
  row(-4.9, -108, -11, { yaw: Math.PI, street: true });
  row(-4.6, 13.5, 108, { yaw: Math.PI, street: true });
  row(6, -165, -12, { yaw: 0, bend: 0.8, skip: 0.1 });
  row(6.4, 14, 60, { yaw: 0, bend: 0.6, skip: 0.12 });
  for (let i = 0; i < 8; i++) row(18.5 + i * 11.6, -168 + (i % 3) * 3, 56, { yaw: i % 2 ? Math.PI : 0, bend: 1.6, skip: 0.13 + i * 0.012 });
  return (cache = out);
}

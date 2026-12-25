// Камни: приплюснутые глыбы с неровным краем — ступени, плиты дорожки, валуны, береговые камни.
import type * as THREE from 'three';
import type { MatName } from '../core/types';
import { noise } from './ground';
import type { Kit, P3 } from './kit';

/** Плоский камень: полуоси rx, rz, высота h; верх почти ровный. rings/seg — подробность. */
export function stone(
  k: Kit,
  m: MatName | THREE.Material,
  x: number,
  y: number,
  z: number,
  rx: number,
  h: number,
  rz: number,
  rings = 4,
  seg = 9,
  rough = 0.12,
) {
  const s = k.rnd() * 90,
    // профиль: низ, пузо, скруглённая кромка, верх
    prof: [number, number][] = [
      [0.9, 0],
      [1, 0.45],
      [0.96, 0.8],
      [0.86, 0.97],
      [0.45, 1.0],
      [0, 1.0],
    ].slice(rings > 3 ? 0 : 1) as [number, number][],
    p = (i: number, j: number): P3 => {
      const a = ((j % seg) / seg) * Math.PI * 2,
        [r, v] = prof[i],
        n = 1 + rough * noise(Math.cos(a) * 1.6 + s, Math.sin(a) * 1.6 + v * 0.8),
        c = Math.cos(a),
        d = Math.sin(a),
        // чуть угловатее круга
        q = 1 / Math.max(Math.abs(c), Math.abs(d)) ** 0.35;
      return [x + c * r * n * q * rx, y + h * v * (1 + 0.05 * noise(c * r * 2 + s, d * r * 2)), z + d * r * n * q * rz];
    };
  for (let i = 0; i + 1 < prof.length; i++)
    for (let j = 0; j < seg; j++) {
      const a = p(i, j + 1),
        b = p(i, j),
        c = p(i + 1, j),
        d = p(i + 1, j + 1),
        flat = i >= 2,
        uv = [a, b, c, d].map(q => (flat ? [q[0], q[2]] : [((j + 0.5) / seg) * (rx + rz) * 3 + (q === a || q === d ? 0.1 : 0), q[1]])) as [
          number,
          number,
        ][];
      if (prof[i + 1][0] === 0) k.tri(m, a, b, c, uv.slice(0, 3));
      else k.quad(m, a, b, c, d, { uv });
    }
}

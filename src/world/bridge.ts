// Длинный деревянный мост: дощатый настил, перила с шарами-гибоси, свайные опоры. Подробно — вокруг позы bridge (z ≈ −96).
import type { Ctx } from '../core/types';
import { BRIDGE, POSES, Y } from '../core/layout';
import { bridgeY, groundY } from './ground';
import { Kit, type P3 } from './kit';

const { x: X, w: W, z0: ZN, z1: ZS } = BRIDGE,
  H = W / 2,
  EYE = POSES.bridge.eye[2];

export function createBridge(ctx: Ctx) {
  const k = new Kit(ctx, ctx.group('bridge'), 51);
  k.cast = false;
  deck(k);
  rails(k);
  bents(k);
  abutments(k);
  k.done('мост');
}
const near = (z: number) => Math.abs(z - EYE) < 26;

function deck(k: Kit) {
  k.at(0, 0, 0);
  k.only('near', () => planks(k, near));
  k.only('far', () => {
    planks(k, () => false);
    lines(k);
  });
  k.only('near', () => beams(k));
}
/** Издали: настил снизу, балки и три нитки перил длинными брусьями. */
function lines(k: Kit) {
  const n = 32;
  for (let i = 0; i < n; i++) {
    const a = ZS + ((ZN - ZS) * i) / n,
      b = ZS + ((ZN - ZS) * (i + 1)) / n,
      bar = (s: number, dx: number, y: number, w: number, h: number, m: 'beam' | 'hullWood') =>
        k.bar(m, [X + s * (H - dx), bridgeY(a) + y, a], [X + s * (H - dx), bridgeY(b) + y, b], w, h, false);
    for (const s of [-1, 1]) {
      bar(s, 0.12, -0.28, 0.24, 0.42, 'beam');
      bar(s, 0.16, 0.95, 0.12, 0.13, 'hullWood');
      bar(s, 0.16, 0.45, 0.06, 0.12, 'hullWood');
    }
    k.quad(
      'beam',
      [X - H + 0.2, bridgeY(a) - 0.09, a],
      [X - H + 0.2, bridgeY(b) - 0.09, b],
      [X + H - 0.2, bridgeY(b) - 0.09, b],
      [X + H - 0.2, bridgeY(a) - 0.09, a],
    );
  }
}
function planks(k: Kit, near: (z: number) => boolean) {
  for (let z: number = ZS; z > ZN + 0.01;) {
    if (near(z)) {
      // отдельные доски с разной высотой и торцами
      const w = 0.24 + 0.03 * k.rnd(),
        e = Math.max(ZN, z - w),
        y = bridgeY(z - w / 2) - 0.004 * k.rnd();
      k.box('hullWood', X - H + 0.05 * k.rnd(), y - 0.07, e + 0.008, X + H - 0.05 * k.rnd(), y, z, '-y');
      z = e;
    } else {
      const e = Math.max(ZN, z - 4),
        a = bridgeY(z),
        b = bridgeY(e);
      k.quad('hullWood', [X + H, a, z], [X + H, b, e], [X - H, b, e], [X - H, a, z], {
        uv: [
          [H, z],
          [H, e],
          [-H, e],
          [-H, z],
        ],
      });
      z = e;
    }
  }
}
/** Продольные балки и колесоотбойный брус. */
function beams(k: Kit) {
  const n = 64;
  for (let i = 0; i < n; i++) {
    const a = ZS + ((ZN - ZS) * i) / n,
      b = ZS + ((ZN - ZS) * (i + 1)) / n;
    for (const s of [-1, 1]) {
      k.bar('beam', [X + s * (H - 0.12), bridgeY(a) - 0.28, a], [X + s * (H - 0.12), bridgeY(b) - 0.28, b], 0.24, 0.42, false);
      k.bar('hullWood', [X + s * (H - 0.16), bridgeY(a) + 0.08, a], [X + s * (H - 0.16), bridgeY(b) + 0.08, b], 0.2, 0.16, false);
    }
    k.quad(
      'beam',
      [X - H + 0.2, bridgeY(a) - 0.09, a],
      [X - H + 0.2, bridgeY(b) - 0.09, b],
      [X + H - 0.2, bridgeY(b) - 0.09, b],
      [X + H - 0.2, bridgeY(a) - 0.09, a],
    );
  }
}

function rails(k: Kit) {
  k.at(0, 0, 0);
  const step = 2,
    n = Math.round((ZS - ZN) / step),
    at = (s: number, i: number, y: number): P3 => {
      const z = ZS - i * step;
      return [X + s * (H - 0.16), bridgeY(z) + y, z];
    };
  for (const s of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const z = ZS - i * step,
        big = i % 5 === 0,
        d = near(z),
        p = at(s, i, 0);
      if (big) {
        k.box('hullWood', p[0] - 0.12, p[1] - 0.3, z - 0.12, p[0] + 0.12, p[1] + 1.12, z + 0.12, '-y');
        k.only('near', () => {
          k.at(p[0], p[1] + 1.12, z);
          giboshi(k, d ? 14 : 6);
          k.at(0, 0, 0);
        });
        k.only('far', () => k.box('bronze', p[0] - 0.1, p[1] + 1.12, z - 0.1, p[0] + 0.1, p[1] + 1.46, z + 0.1, '-y'));
      } else k.box('hullWood', p[0] - 0.05, p[1], z - 0.05, p[0] + 0.05, p[1] + 0.9, z + 0.05, '-y+y');
      if (i === n) break;
      const q = d ? 9 : 5;
      k.only('near', () => {
        k.rod('hullWood', at(s, i, 0.95), at(s, i + 1, 0.95), 0.062, 0.062, q, { caps: false });
        k.bar('hullWood', at(s, i, 0.6), at(s, i + 1, 0.6), 0.06, 0.1, false);
        k.bar('hullWood', at(s, i, 0.3), at(s, i + 1, 0.3), 0.06, 0.1, false);
        if (d)
          for (const u of [0.25, 0.5, 0.75]) {
            const a = at(s, i + u, 0.3);
            k.box('hullWood', a[0] - 0.02, a[1], a[2] - 0.03, a[0] + 0.02, a[1] + 0.3, a[2] + 0.03, '-y+y');
          }
      });
    }
}
/** Гибоси — медная «луковица» на столбе. */
export function giboshi(k: Kit, seg: number) {
  k.lathe(
    'bronze',
    [
      [0.135, -0.16],
      [0.135, 0.03],
      [0.1, 0.05],
      [0.085, 0.1],
      [0.125, 0.16],
      [0.13, 0.22],
      [0.1, 0.29],
      [0.04, 0.34],
      [0.012, 0.4],
      [0, 0.41],
    ],
    seg,
  );
}

function bents(k: Kit) {
  k.at(0, 0, 0);
  for (let z = ZS - 9; z > ZN + 5; z -= 8) {
    const y = bridgeY(z) - 0.5,
      bed = Math.max(-7.5, groundY(X, z) - 0.5),
      seg = z > EYE - 40 ? 8 : 6;
    for (const u of [-2.4, 0, 2.4]) k.rod('bark', [X + u * 1.16, bed, z], [X + u, y, z], 0.21, 0.18, seg, { caps: false });
    k.bar('beam', [X - H - 0.35, y + 0.0, z], [X + H + 0.35, y + 0.0, z], 0.34, 0.36);
    k.bar('beam', [X - 2.75, Y.water + 1.35, z + 0.2], [X + 2.75, Y.water + 1.35, z + 0.2], 0.12, 0.26);
    if (y > Y.water + 4) {
      k.bar('beam', [X - 2.6, Y.water + 1.6, z - 0.2], [X + 2.4, y - 0.3, z - 0.2], 0.1, 0.22);
      k.bar('beam', [X + 2.6, Y.water + 1.6, z + 0.2], [X - 2.4, y - 0.3, z + 0.2], 0.1, 0.22);
    }
    // ледорез выше по течению
    k.rod('bark', [X + 4.6, -7.4, z], [X + 4.35, Y.water + 1.1, z], 0.2, 0.18, 6);
  }
}
/** Каменные береговые устои: закрывают торец настила и стык с землёй. */
function abutments(k: Kit) {
  k.at(0, 0, 0);
  const top = bridgeY(ZS);
  k.box('stoneWall', X - H - 0.5, -5, ZS - 3.6, X + H + 0.5, top - 0.5, ZS + 0.3);
  for (const s of [-1, 1]) k.box('stoneWall', X + s * (H + 0.25) - 0.3, -5, ZS - 3.6, X + s * (H + 0.25) + 0.3, top + 0.25, ZS + 1.6);
  k.box('stoneWall', X - H - 0.5, -6, ZN - 0.4, X + H + 0.5, bridgeY(ZN) - 0.5, ZN + 3);
}

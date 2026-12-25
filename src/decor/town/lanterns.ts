// Бумажные фонари: один материал с рисунком на листе, экземпляры качает вершинный шейдер; гирлянды и кронштейны.
import * as THREE from 'three';
import type { Ctx } from '../../core/types';
import { LANTERN_CELLS, lanternTexture } from './atlas';
import { matrix, sag, type Kit, type V3 } from './kit';
import { hang, type Mats } from './mats';

export type Shape = 'round' | 'long' | 'big';
/** Рисунок: 0 — «праздник» с красными поясами, 1 — красный, 2 — «прохлада», 3 — полосатый. */
export type Look = 0 | 1 | 2 | 3;
const SIZE: Record<Shape, [r: number, h: number, pow: number]> = { round: [0.15, 0.3, 2.2], long: [0.115, 0.42, 4], big: [0.25, 0.62, 3.4] };

/** Точка подвеса — начало координат, фонарь висит вниз на шнурке. */
function geometry(shape: Shape, look: Look, fine: boolean) {
  const [r, h, pow] = SIZE[shape],
    n = fine ? 14 : 7,
    seg = fine ? 14 : 9,
    cord = 0.07,
    pts: THREE.Vector2[] = [new THREE.Vector2(0.001, -h)];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      q = Math.pow(1 - Math.pow(Math.abs(t * 2 - 1), pow), 1 / pow),
      rib = fine && i % 2 ? 0.965 : 1;
    pts.push(new THREE.Vector2(Math.max(r * q * rib, r * 0.5), -h + h * t));
  }
  pts.push(new THREE.Vector2(0.004, 0), new THREE.Vector2(0.004, cord));
  const g = new THREE.LatheGeometry(pts, seg).translate(0, -cord, 0),
    uv = g.attributes.uv,
    p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const v = THREE.MathUtils.clamp((p.getY(i) + cord + h) / h, 0.01, 0.99);
    uv.setXY(i, (look + 0.004 + uv.getX(i) * 0.992) / LANTERN_CELLS, v);
  }
  return g;
}
interface Bag {
  shape: Shape;
  look: Look;
  fine: boolean;
  list: THREE.Matrix4[];
}
export class Lanterns {
  readonly mat: THREE.MeshStandardMaterial;
  private bags = new Map<string, Bag & { kit: Kit }>();
  count = 0;
  constructor(ctx: Ctx, mats: Mats) {
    const map = lanternTexture();
    this.mat = mats.once('lantern', () => {
      const m = mats.plain(0.75);
      m.map = map;
      m.emissiveMap = map;
      m.emissive.set(0xffb066);
      m.emissiveIntensity = 0;
      return hang(m) as THREE.MeshStandardMaterial;
    });
    void ctx;
  }
  /** p — точка подвеса в системе области. */
  add(kit: Kit, p: V3, shape: Shape = 'round', look: Look = 0, yaw = 0, s = 1, fine = true) {
    const key = [kit.area, shape, look, fine].join();
    let b = this.bags.get(key);
    if (!b) this.bags.set(key, (b = { kit, shape, look, fine, list: [] }));
    b.list.push(matrix(p, [0, yaw, 0], s));
    this.count++;
  }
  /** Гирлянда: провисший шнур с фонарями через step метров; looks чередуются. */
  garland(kit: Kit, a: V3, b: V3, drop: number, step: number, looks: Look[], o: { shape?: Shape; s?: number; fine?: boolean; skip?: number } = {}) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.max(2, Math.round(len / step));
    kit.tube('rubber', sag(a, b, drop, 14), 0.009, 14, 3);
    sag(a, b, drop, n).forEach((p, i) => {
      if (i < (o.skip ?? 1) || i > n - (o.skip ?? 1)) return;
      this.add(kit, p, o.shape ?? 'round', looks[i % looks.length], i * 1.3, o.s ?? 1, o.fine ?? true);
    });
  }
  build() {
    for (const b of this.bags.values()) b.kit.many(geometry(b.shape, b.look, b.fine), this.mat, b.list)!.name = 'фонари';
  }
}

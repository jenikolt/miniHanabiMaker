// Бумажные фонари: один материал с рисунком на листе, экземпляры качает вершинный шейдер; гирлянды и кронштейны.
import * as THREE from 'three';
import { LANTERN_CELLS, lanternTexture } from './atlas';
import { matrix, sag, type Kit, type V3 } from './kit';
import { hang, type Mats } from './mats';

export type Shape = 'round' | 'long' | 'big';
/** Рисунок: 0 — «праздник» с красными поясами, 1 — красный, 2 — «прохлада», 3 — полосатый. */
export type Look = 0 | 1 | 2 | 3;
const SIZE: Record<Shape, [r: number, h: number, pow: number]> = {
  round: [0.15, 0.3, 2.2],
  long: [0.115, 0.42, 4],
  big: [0.25, 0.62, 3.4],
};

/** Точка подвеса — начало координат, фонарь висит вниз на шнурке. lod: 3 — у самых глаз, 2 — рядом, 1 — через улицу, 0 — огонёк вдали. */
function geometry(shape: Shape, lod: 0 | 1 | 2 | 3) {
  const [r, h, pow] = SIZE[shape],
    n = [3, 4, 10, 14][lod],
    seg = [6, 7, 12, 20][lod],
    cord = 0.07,
    pts: THREE.Vector2[] = lod ? [new THREE.Vector2(0.001, -h)] : [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      q = Math.pow(1 - Math.pow(Math.abs(t * 2 - 1), pow), 1 / pow),
      rib = lod > 1 && i % 2 ? 0.965 : 1;
    pts.push(new THREE.Vector2(Math.max(r * q * rib, r * 0.5), -h + h * t));
  }
  if (lod) pts.push(new THREE.Vector2(0.004, 0));
  if (lod > 1) pts.push(new THREE.Vector2(0.004, cord));
  const g = new THREE.LatheGeometry(pts, seg).translate(0, -cord, 0),
    uv = g.attributes.uv,
    p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const v = THREE.MathUtils.clamp((p.getY(i) + cord + h) / h, 0.03, 0.97);
    uv.setXY(i, (0.004 + uv.getX(i) * 0.992) / LANTERN_CELLS, v);
  }
  return g;
}
interface Bag {
  kit: Kit;
  shape: Shape;
  fine: boolean;
  list: THREE.Matrix4[];
  looks: number[];
}
export class Lanterns {
  readonly mat: THREE.MeshStandardMaterial;
  private bags = new Map<string, Bag>();
  /** Подробные и дальние копии: видна одна из двух. */
  private pairs: { kit: Kit; near: THREE.Object3D[]; far: THREE.Object3D }[] = [];
  count = 0;
  constructor(mats: Mats) {
    const map = lanternTexture();
    this.mat = mats.once('lantern', () => {
      const m = mats.plain(0.75);
      m.map = map;
      m.emissiveMap = map;
      m.emissive.set(0xffa860);
      m.emissiveIntensity = 0;
      return hang(m) as THREE.MeshStandardMaterial;
    });
    this.mat.name = 'glowLanternFest'; // по этому имени художник ищет, где висят фонари, и ставит лампы
  }
  /** p — точка подвеса в мировых координатах; kit — общий набор области. */
  add(kit: Kit, p: V3, shape: Shape = 'round', look: Look = 0, yaw = 0, s = 1, fine = true) {
    const key = [kit.area, shape, fine].join();
    let b = this.bags.get(key);
    if (!b) this.bags.set(key, (b = { kit, shape, fine, list: [], looks: [] }));
    b.list.push(matrix(p, [0, yaw, 0], s));
    b.looks.push(look);
    this.count++;
  }
  /** Подвес в местной системе узла набора. */
  local(kit: Kit, p: V3, shape: Shape, look: Look, yaw = 0, s = 1) {
    kit.root.updateWorldMatrix(true, false);
    const w = new THREE.Vector3(...p).applyMatrix4(kit.root.matrixWorld);
    this.add(kit, [w.x, w.y, w.z], shape, look, yaw, s);
  }
  /** Гирлянда: провисший шнур с фонарями через step метров; looks чередуются. */
  garland(
    kit: Kit,
    a: V3,
    b: V3,
    drop: number,
    step: number,
    looks: Look[],
    o: { shape?: Shape; s?: number; fine?: boolean; skip?: number } = {},
  ) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.max(2, Math.round(len / step)),
      m = o.fine === false ? 6 : 12;
    kit.tube('rubber', sag(a, b, drop, m), 0.009, m, 3);
    sag(a, b, drop, n).forEach((p, i) => {
      if (i < (o.skip ?? 1) || i > n - (o.skip ?? 1)) return;
      this.add(kit, p, o.shape ?? 'round', looks[i % looks.length], i * 1.3, o.s ?? 1, o.fine ?? true);
    });
  }
  /** near — точка и радиус, внутри которых область показывает подробные фонари. */
  build() {
    const areas = new Map<Kit, Bag[]>();
    const put = (kit: Kit, shape: Shape, lod: 0 | 1 | 2 | 3, list: THREE.Matrix4[], looks: number[]) => {
      const g = geometry(shape, lod);
      g.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(looks), 1));
      const o = kit.many(g, this.mat, list)!;
      o.name = 'фонари';
      return o;
    };
    for (const b of this.bags.values()) {
      const l = [...areas].find(q => q[0].area === b.kit.area);
      l ? l[1].push(b) : areas.set(b.kit, [b]);
    }
    for (const [kit, bags] of areas) {
      const near = bags.map(b => put(kit, b.shape, b.fine ? (kit.area === 'boat' ? 3 : 2) : 1, b.list, b.looks)),
        rest = bags.flatMap(b => {
          const k = SIZE[b.shape][1] / SIZE.round[1];
          return b.list.map((m, i) => ({
            m: m.clone().scale(new THREE.Vector3(SIZE[b.shape][0] / SIZE.round[0], k, SIZE[b.shape][0] / SIZE.round[0])),
            l: b.looks[i],
          }));
        }),
        far = put(
          kit,
          'round',
          0,
          rest.map(q => q.m),
          rest.map(q => q.l),
        );
      this.pairs.push({ kit, near, far });
    }
  }
  see(close: (area: string) => boolean) {
    for (const p of this.pairs) {
      const c = close(p.kit.area);
      p.far.visible = !c;
      for (const o of p.near) o.visible = c;
    }
  }
}

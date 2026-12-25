// Сушка на веранде и полка готовых шаров.
import * as THREE from 'three';
import type { Ctx, Shell, Star } from '../core/types';
import { ANCHORS } from '../core/layout';
import { SHELF_SCALE } from './ball';
import { merge, mesh, rng, v3 } from './kit';
import { RBALL, dress, wrapMaterial, type Dress } from './shellgeo';
import { StarBatch, wholeStar } from './starmesh';
const COLS = 9,
  ROWS = 12,
  CELL = COLS * ROWS,
  PLACES = 7;
export const shelfAt = (i: number) => {
  const p = ANCHORS.shelf;
  return new THREE.Vector3(p[0], p[1], p[2] + (Math.min(PLACES - 1, Math.max(0, i)) - (PLACES - 1) / 2) * 0.25);
};
/** Два поддона, в каждом по две партии звёзд. */
export class Drying {
  private batch: StarBatch[] = [];
  private pos: THREE.Matrix4[] = [];
  private key = '';
  private frames: THREE.Object3D[] = [];
  private on = true;
  /** Вечером поддоны убраны: на веранде сидит кот. */
  trays(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    this.show();
  }
  private show() {
    for (const t of this.frames) t.visible = this.on;
    for (const q of this.batch) if (q) q.mesh.visible = this.on && q.mesh.userData.used;
  }
  constructor(private ctx: Ctx) {
    const area = ctx.group('workshop'),
      [x, y, z] = ANCHORS.drying,
      r = rng(41);
    for (const s of [-1, 1]) {
      const t = ctx.assets.has('drying_tray') ? ctx.assets.model('drying_tray') : this.tray();
      t.position.set(x + s * 0.47, y - 0.06, z + (s > 0 ? 0.02 : 0));
      t.rotation.y = s * 0.015;
      t.userData.dynamic = true;
      t.traverse(o => (o.castShadow = false));
      this.frames.push(t);
      area.add(t);
    }
    const E = new THREE.Euler();
    for (let b = 0; b < 4; b++)
      for (let i = 0; i < CELL; i++) {
        const cx = x + (b < 2 ? -0.47 : 0.47) + (b % 2 ? 0.21 : -0.21),
          px = cx + ((i % COLS) - (COLS - 1) / 2) * 0.0425 + (r() - 0.5) * 0.012,
          pz = z + (Math.floor(i / COLS) - (ROWS - 1) / 2) * 0.0435 + (r() - 0.5) * 0.012;
        this.pos.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(px, y + 0.004, pz),
            new THREE.Quaternion().setFromEuler(E.set(r() * 6, r() * 6, r() * 6)),
            new THREE.Vector3(1, 1, 1).multiplyScalar(0.0162 * (0.94 + r() * 0.12)),
          ),
        );
      }
  }
  private tray() {
    const g = new THREE.Group(),
      b = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z),
      W = 0.9,
      D = 0.6,
      net: THREE.BufferGeometry[] = [];
    g.add(
      mesh(
        merge([b(W, 0.06, 0.02, 0, 0.03, D / 2 - 0.01), b(W, 0.06, 0.02, 0, 0.03, 0.01 - D / 2), b(0.02, 0.06, D - 0.04, W / 2 - 0.01, 0.03, 0), b(0.02, 0.06, D - 0.04, 0.01 - W / 2, 0.03, 0), b(0.014, 0.05, D - 0.04, 0, 0.03, 0)]),
        this.ctx.mats.get('cypress'),
      ),
    );
    for (let i = 1; i < 44; i++) net.push(b(0.0022, 0.0022, D - 0.04, -W / 2 + (i * W) / 44, 0.046, 0));
    for (let i = 1; i < 29; i++) net.push(b(W - 0.04, 0.0022, 0.0022, 0, 0.048, -D / 2 + (i * D) / 29));
    g.add(mesh(merge(net), this.ctx.mats.get('bamboo'), false));
    return g;
  }
  /** Партии создаются при первом обращении: до сушки они не нужны. */
  set(stars: Star[], k: number) {
    const key = stars.map(s => s.id + s.layers.join()).join('|');
    if (key !== this.key) {
      this.key = key;
      for (let b = 0; b < 4; b++) {
        const s = stars[b];
        if (!s) {
          if (this.batch[b]) this.batch[b].mesh.userData.used = false;
          continue;
        }
        let q = this.batch[b];
        if (!q) {
          q = this.batch[b] = new StarBatch(this.ctx, wholeStar(1), CELL);
          q.mesh.userData.dynamic = true;
          for (let i = 0; i < CELL; i++) q.mesh.setMatrixAt(i, this.pos[b * CELL + i]);
          q.mesh.computeBoundingSphere();
          q.mesh.frustumCulled = true;
          this.ctx.group('workshop').add(q.mesh);
        }
        q.mesh.userData.used = true;
        for (let i = 0; i < CELL; i++) q.layers(i, s.layers);
      }
      this.show();
    }
    for (const q of this.batch) if (q) q.u.uWet.value = 1 - Math.min(1, Math.max(0, k));
  }
}
/** Готовые шары: вид зависит от ленты, хвоста и имени. */
export class Shelf {
  private at: ({ id: string; g: THREE.Group; d: Dress } | null)[] = Array(PLACES).fill(null);
  private geo = new THREE.SphereGeometry(RBALL * 1.006, 40, 26);
  constructor(private ctx: Ctx) {}
  put(i: number, s: Shell | null) {
    i = Math.min(PLACES - 1, Math.max(0, i));
    const id = s ? [s.id, s.name, s.ribbon, s.tail].join('|') : '',
      was = this.at[i];
    if ((was?.id ?? '') === id) return;
    if (was) {
      was.g.removeFromParent();
      was.d.dispose();
      this.at[i] = null;
    }
    if (s) {
      const g = new THREE.Group(),
        d = dress(this.ctx, s),
        b = mesh(this.geo, wrapMaterial(this.ctx));
      b.rotation.set(i * 1.3, i * 2.1, 0);
      g.add(b, d.root);
      g.userData.dynamic = true;
      g.position.copy(shelfAt(i)).add(v3([0, RBALL * SHELF_SCALE, 0]));
      g.scale.setScalar(SHELF_SCALE);
      g.rotation.y = -Math.PI / 2 + Math.sin(i * 7) * 0.12;
      this.ctx.group('workshop').add(g);
      this.at[i] = { id, g, d };
    }
    this.ctx.shadowsDirty();
  }
  set(shells: Shell[]) {
    // на полке семь мест: видны последние шары
    const l = shells.slice(-PLACES);
    for (let i = 0; i < PLACES; i++) this.put(i, l[i] ?? null);
  }
}

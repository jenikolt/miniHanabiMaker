// Сушка на веранде и полка готовых шаров.
import * as THREE from 'three';
import type { Ctx, Shell, Star } from '../core/types';
import { ANCHORS } from '../core/layout';
import { SHELF_SCALE } from './ball';
import { merge, mesh, rng } from './kit';
import { RBALL, dress, wrapMaterial, type Dress } from './shellgeo';
import { slim } from './slim';
import { StarBatch, wholeStar } from './starmesh';
const COLS = 9,
  ROWS = 12,
  CELL = COLS * ROWS,
  PLACES = 7;
export const shelfAt = (i: number) => {
  const p = ANCHORS.shelf;
  return new THREE.Vector3(p[0], p[1], p[2] + (Math.min(PLACES - 1, Math.max(0, i)) - (PLACES - 1) / 2) * 0.25);
};
/** Два поддона, в каждом по две партии звёзд; вечером убраны: на веранде сидит кот. */
export class Drying {
  private root = new THREE.Group();
  private batch: StarBatch;
  private pos: THREE.Matrix4[] = [];
  private key = '';
  constructor(ctx: Ctx) {
    const [x, y, z] = ANCHORS.drying,
      r = rng(41),
      E = new THREE.Euler(),
      frames = new THREE.Group();
    for (const s of [-1, 1]) {
      const t = ctx.assets.has('drying_tray') ? ctx.assets.model('drying_tray') : this.tray(ctx);
      t.position.set(x + s * 0.47, y - 0.06, z + (s > 0 ? 0.02 : 0));
      t.rotation.y = s * 0.015;
      frames.add(t);
    }
    this.root.name = 'drying';
    this.root.userData.dynamic = true;
    this.root.add(slim(ctx, frames, 'cypress'));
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
    this.batch = new StarBatch(ctx, wholeStar(1), 4 * CELL);
    this.batch.mesh.visible = false;
    this.root.add(this.batch.mesh);
    ctx.group('workshop').add(this.root);
  }
  trays(on: boolean) {
    this.root.visible = on;
  }
  private tray(ctx: Ctx) {
    const g = new THREE.Group(),
      b = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    g.add(
      mesh(
        merge([
          b(0.9, 0.06, 0.02, 0, 0.03, 0.29),
          b(0.9, 0.06, 0.02, 0, 0.03, -0.29),
          b(0.02, 0.06, 0.56, 0.44, 0.03, 0),
          b(0.02, 0.06, 0.56, -0.44, 0.03, 0),
          b(0.86, 0.004, 0.56, 0, 0.044, 0),
        ]),
        ctx.mats.get('cypress'),
      ),
    );
    return g;
  }
  set(stars: Star[], k: number) {
    const key = stars.map(s => s.id + s.layers.join()).join('|');
    if (key !== this.key) {
      this.key = key;
      // занятые партии идут подряд: пустых экземпляров не рисуем
      let n = 0;
      stars.slice(0, 4).forEach((s, b) => {
        for (let i = 0; i < CELL; i++, n++) {
          this.batch.mesh.setMatrixAt(n, this.pos[b * CELL + i]);
          this.batch.layers(n, s.layers);
        }
      });
      this.batch.mesh.count = n;
      this.batch.mesh.instanceMatrix.needsUpdate = true;
      this.batch.mesh.visible = n > 0;
    }
    this.batch.u.uWet.value = 1 - Math.min(1, Math.max(0, k));
  }
}
/** Готовые шары: вид зависит от ленты, хвоста и имени. */
export class Shelf {
  private at: ({ id: string; g: THREE.Group; d: Dress } | null)[] = Array(PLACES).fill(null);
  private balls: THREE.InstancedMesh;
  constructor(private ctx: Ctx) {
    this.balls = new THREE.InstancedMesh(new THREE.SphereGeometry(RBALL * 1.006, 32, 20), wrapMaterial(ctx), PLACES);
    this.balls.count = 0;
    this.balls.castShadow = this.balls.receiveShadow = true;
    this.balls.frustumCulled = false;
    ctx.group('workshop').add(this.balls);
  }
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
      const d = dress(this.ctx, s),
        g = new THREE.Group();
      // убранство шара — одна сетка, бирка с именем — вторая
      slim(this.ctx, d.root, 'rope', { keep: /^tag/ });
      g.add(d.root);
      g.userData.dynamic = true;
      g.position.copy(shelfAt(i));
      g.position.y += RBALL * SHELF_SCALE;
      g.scale.setScalar(SHELF_SCALE);
      g.rotation.y = -Math.PI / 2 + Math.sin(i * 7) * 0.12;
      this.ctx.group('workshop').add(g);
      this.at[i] = { id, g, d };
    }
    let n = 0;
    this.at.forEach((q, k) => {
      if (!q) return;
      E.set(k * 1.3, k * 2.1, 0);
      this.balls.setMatrixAt(n++, M.compose(q.g.position, Q.setFromEuler(E), S.setScalar(SHELF_SCALE)));
    });
    this.balls.count = n;
    this.balls.instanceMatrix.needsUpdate = true;
    this.ctx.shadowsDirty();
  }
  set(shells: Shell[]) {
    // на полке семь мест: видны последние шары
    const l = shells.slice(-PLACES);
    for (let i = 0; i < PLACES; i++) this.put(i, l[i] ?? null);
  }
}
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  S = new THREE.Vector3();

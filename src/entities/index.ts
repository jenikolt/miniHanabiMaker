import type { Ctx, Part } from '../core/types';
import { Ball } from './ball';
import { Bowl } from './bowl';
import { Clock } from './kit';
import { Pan } from './pan';
import { Drying, Shelf, shelfAt } from './racks';
import * as THREE from 'three';
import { ANCHORS } from '../core/layout';
/** Аниматор: устройства мастерской, кот, люди, лодки, ветер и мелкая жизнь. */
export function createEntities(ctx: Ctx): Part {
  const clock = new Clock(),
    pan = new Pan(ctx, clock),
    shelf = new Shelf(ctx),
    ball = new Ball(ctx, clock, shelfAt, (i, s) => shelf.put(i, s)),
    bowl = new Bowl(ctx, clock, () => ball.show(true)),
    drying = new Drying(ctx),
    shop = ctx.group('workshop');
  ctx.entities = {
    pan,
    bowl,
    ball,
    drying: (s, k) => drying.set(s, k),
    shelf: s => shelf.set(s),
    shelfAt,
    cat: { go() {}, pet: () => clock.run(1), at: () => new THREE.Vector3(...ANCHORS.catDay) },
    master: { light: () => clock.run(1.5) },
    couple() {},
  };
  return {
    update(dt) {
      clock.update(dt);
      if (shop.visible) {
        pan.update(dt);
        bowl.update(dt);
        ball.update(dt);
      }
    },
  };
}

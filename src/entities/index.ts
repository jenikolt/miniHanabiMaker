import * as THREE from 'three';
import type { AreaId, Ctx, Part } from '../core/types';
import { Couple, Master } from './actors';
import { Ambient } from './ambient';
import { Ball } from './ball';
import { Bowl } from './bowl';
import { Cat } from './cat';
import { Crowd } from './crowd';
import { Clock } from './kit';
import { Pan } from './pan';
import { Drying, Shelf, shelfAt } from './racks';
import { River, Wind } from './river';
import { Watch } from './sky-watch';
/** Аниматор: устройства мастерской, кот, люди, лодки, ветер и мелкая жизнь. */
export function createEntities(ctx: Ctx): Part {
  const shop = ctx.group('workshop'),
    water = ctx.group('river'),
    // устройства южнее z = −1.7: из окна их не видно, группа гаснет целиком
    desk = new THREE.Group(),
    inner = Object.create(ctx, { group: { value: (a: AreaId) => (a === 'workshop' ? desk : ctx.group(a)) } }) as Ctx;
  desk.name = 'devices';
  desk.userData.dynamic = true;
  shop.add(desk);
  const clock = new Clock(),
    watch = new Watch(ctx),
    pan = new Pan(inner, clock),
    shelf = new Shelf(inner),
    ball = new Ball(inner, clock, shelfAt, (i, s) => shelf.put(i, s)),
    bowl = new Bowl(inner, clock, () => ball.show(true)),
    drying = new Drying(ctx),
    cat = new Cat(ctx, clock, watch),
    couple = new Couple(ctx, clock, watch),
    master = new Master(ctx, clock, watch),
    crowd = new Crowd(ctx, watch),
    river = new River(ctx),
    wind = new Wind(ctx),
    ambient = new Ambient(ctx);
  ctx.entities = {
    pan,
    bowl,
    ball,
    drying: (s, k) => drying.set(s, k),
    shelf: s => shelf.set(s),
    shelfAt,
    cat: {
      go: w => {
        cat.go(w);
        drying.trays(w === 'day');
      },
      pet: () => cat.pet(),
      at: () => cat.at(),
    },
    master: { light: () => master.light() },
    couple: k => couple.set(k),
  };
  return {
    update(dt, t) {
      clock.update(dt);
      watch.update(dt);
      if (shop.visible) {
        desk.visible = ctx.rig.pose !== 'window' || ctx.rig.moving;
        if (desk.visible) {
          pan.update(dt);
          bowl.update(dt);
          ball.update(dt);
        }
        cat.update(dt);
        wind.update(t);
      }
      if (water.visible) river.update(dt, t);
      couple.update(dt);
      master.update(dt);
      crowd.update(dt, t);
      ambient.update(t);
    },
  };
}

// Декоратор интерьера: мастерская, веранда, двор. Порядок: бумаги → предметы → звёзды → следы → склейка прозрачного.
import * as THREE from 'three';
import { bake } from '../core/bake';
import type { Ctx, Part } from '../core/types';
import { doma } from './workshop/doma';
import { dayYard, engawa, yard } from './workshop/engawa';
import { Kit, joinClear, thrift } from './workshop/kit';
import { Papers } from './workshop/papers';
import { room } from './workshop/room';
import { Shells, StarField } from './workshop/shells';
import { traces } from './workshop/traces';

export function createWorkshop(ctx: Ctx): Part {
  const papers = new Papers(ctx),
    inner = new Kit(ctx, 'workshop', papers),
    outer = new Kit(ctx, 'yard', papers),
    shells = new Shells(inner),
    areas = [inner.root, outer.root],
    before = areas.map(g => new Set(g.children)),
    mine = (i: number) => areas[i].children.filter(c => !before[i].has(c)),
    day = new THREE.Group(),
    rack = new StarField(inner, inner.root),
    loose = new StarField(inner, inner.root),
    sunny = new StarField(outer, day);
  room(inner, shells, rack);
  doma(inner, loose);
  const tail = engawa(inner, shells);
  traces(inner, loose);
  yard(outer);
  // то, что к вечеру уносят со двора, склеено отдельно
  day.name = 'день во дворе';
  areas[1].add(day);
  outer.root = day;
  dayYard(outer, sunny);
  thrift(inner, mine(0));
  thrift(outer, mine(1));
  sunny.build();
  bake(day);
  day.userData.dynamic = true;
  rack.build('in');
  loose.build();
  areas.forEach(joinClear);
  // прячем и возвращаем при смене позы: на глазах ничего не исчезает
  ctx.events.on('pose', () => (day.visible = Math.max(ctx.env.night, ctx.env.nightTo) < 0.5));
  return {
    update(_dt, t) {
      const w = ctx.env.wind;
      if (ctx.env.night > 0.9) day.visible = false;
      if (!tail) return;
      tail.rotation.y = 0.4 + Math.sin(t * 0.7) * 0.9 * w;
      tail.rotation.z = (Math.sin(t * 2.3) * 0.12 + Math.sin(t * 5.1) * 0.05) * (0.3 + w);
    },
  };
}

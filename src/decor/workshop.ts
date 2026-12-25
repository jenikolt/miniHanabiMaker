// Декоратор интерьера: мастерская, веранда, двор. Порядок: бумаги → предметы → звёзды → следы → склейка прозрачного.
import type { Ctx, Part } from '../core/types';
import { doma } from './workshop/doma';
import { engawa, yard } from './workshop/engawa';
import { Kit, joinClear } from './workshop/kit';
import { Papers } from './workshop/papers';
import { room } from './workshop/room';
import { Shells, StarField } from './workshop/shells';
import { traces } from './workshop/traces';

export function createWorkshop(ctx: Ctx): Part {
  const papers = new Papers(ctx),
    inner = new Kit(ctx, 'workshop', papers),
    outer = new Kit(ctx, 'yard', papers),
    shells = new Shells(inner),
    a = new StarField(inner),
    b = new StarField(outer);
  room(inner, shells, a);
  doma(inner, a);
  engawa(inner, shells);
  yard(outer, b);
  traces(inner, a);
  a.build();
  b.build();
  joinClear(ctx.group('workshop'));
  joinClear(ctx.group('yard'));
  return {};
}

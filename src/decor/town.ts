// Декоратор 2: точки просмотра фейерверка — улица праздника, холм, крыши, мост, лодка, баржа. Части — в src/decor/town/.
import type { AreaId, Ctx, Part } from '../core/types';
import { signsTexture } from './town/atlas';
import { createBarge } from './town/barge';
import { createBoat } from './town/boat';
import { createBridge } from './town/bridge';
import { createHill } from './town/hill';
import { Kit } from './town/kit';
import { Lanterns } from './town/lanterns';
import { lit, Mats, U } from './town/mats';
import { createRoofs } from './town/roofs';
import { createStreet } from './town/street';

export function createTown(ctx: Ctx): Part {
  const mats = new Mats(ctx),
    kit = (a: AreaId, glow = 0) => new Kit(ctx, a, mats, glow),
    lan = new Lanterns(ctx, mats),
    map = signsTexture(),
    sign = mats.once('sign', () => {
      const m = mats.plain(0.8);
      m.map = map;
      return lit(m, 0.34);
    }),
    guard = (name: string, f: () => void) => {
      try {
        f();
      } catch (e) {
        console.error('Экстерьер', name, e);
      }
    };
  guard('улица', () => createStreet(kit('street', 0.34), sign, lan));
  guard('холм', () => createHill(kit('hill'), sign, lan));
  guard('крыши', () => createRoofs(kit('town'), sign, lan));
  guard('мост', () => createBridge(kit('bridge', 0.2), sign, lan));
  guard('лодка', () => createBoat(kit('boat', 0.2), sign, lan));
  guard('баржа', () => createBarge(kit('barge'), sign, lan));
  lan.build();
  return {
    update(_dt, t) {
      const e = ctx.env;
      U.uT.value = t;
      U.uWind.value = e.wind;
      U.uLit.value = e.lanterns;
      lan.mat.emissiveIntensity = e.lanterns * 1.7;
    },
  };
}

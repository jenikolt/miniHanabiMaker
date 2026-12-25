// Декоратор 2: точки просмотра фейерверка — улица праздника, холм, крыши, мост, лодка, баржа. Части — в src/decor/town/.
// У каждой области два набора: общий (виден отовсюду) и ближний (мелочи, только когда камера рядом).
import * as THREE from 'three';
import { BARGE, BOAT, BRIDGE, POSES } from '../core/layout';
import type { AreaId, Ctx, Part } from '../core/types';
import { signsTexture } from './town/atlas';
import { createBarge } from './town/barge';
import { createBoat } from './town/boat';
import { createBridge } from './town/bridge';
import { createHill } from './town/hill';
import { Kit, type Near } from './town/kit';
import { Lanterns } from './town/lanterns';
import { lit, Mats, U } from './town/mats';
import { createRoofs } from './town/roofs';
import { createStreet } from './town/street';

const NEAR: Partial<Record<AreaId, Near>> = {
  street: { at: [-44, 0, -10], r: 34 },
  hill: { at: [82, 25, 45], r: 40 },
  town: { at: [...POSES.roofs.eye], r: 26 },
  bridge: { at: [BRIDGE.x, 5, -98], r: 45 },
  boat: { at: [BOAT.x, BOAT.y, BOAT.z], r: 15 },
  barge: { at: [BARGE.x, BARGE.y, BARGE.z], r: 24 },
};
export function createTown(ctx: Ctx): Part {
  const mats = new Mats(ctx),
    kits: Kit[] = [],
    pair = (a: AreaId, glow = 0): [Kit, Kit] => {
      const p: [Kit, Kit] = [new Kit(ctx, a, mats, glow, undefined, a !== 'town'), new Kit(ctx, a, mats, glow, NEAR[a], a !== 'town')];
      kits.push(...p);
      return p;
    },
    lan = new Lanterns(mats),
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
  guard('улица', () => createStreet(...pair('street', 0.34), sign, lan));
  guard('холм', () => createHill(pair('hill')[1], sign, lan));
  guard('крыши', () => createRoofs(...pair('town'), lan));
  guard('мост', () => createBridge(...pair('bridge', 0.2), sign, lan));
  guard('лодка', () => createBoat(...pair('boat', 0.2), sign, lan));
  guard('баржа', () => createBarge(...pair('barge'), sign, lan));
  lan.build();
  for (const k of kits) guard('склейка', () => k.finish());
  const eye = new THREE.Vector3(),
    close = (a: string) => {
      const n = NEAR[a as AreaId]!;
      return (eye.x - n.at[0]) ** 2 + (eye.y - n.at[1]) ** 2 + (eye.z - n.at[2]) ** 2 < n.r * n.r;
    };
  return {
    update(_dt, t) {
      const e = ctx.env;
      eye.copy(ctx.camera.position);
      for (const k of kits) k.see(eye);
      lan.see(close);
      U.uT.value = t;
      U.uWind.value = e.wind;
      U.uLit.value = e.lanterns;
      lan.mat.emissiveIntensity = e.lanterns * 1.15;
    },
  };
}

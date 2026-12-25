import * as THREE from 'three';
import type { Ctx, Part } from '../core/types';
import { createBeam } from './beam';
import { loadBrush } from './font';
import { lightRig } from './lights';
import { createMats } from './materials';
import { patchStandard } from './shade';
import { createSky } from './sky';
import { createWater } from './water';
export { brushReady } from './font';
/** Художник: материалы, свет, небо, вода. Кадр собирает post.ts. */
export function createArt(ctx: Ctx): Part {
  const noise = ctx.assets.texture('noise');
  if (noise) {
    noise.colorSpace = THREE.NoColorSpace;
    noise.minFilter = THREE.LinearMipmapLinearFilter;
  }
  for (const n of ['poster', 'scroll']) {
    const t = ctx.assets.texture(n);
    if (t) t.colorSpace = THREE.SRGBColorSpace;
  }
  // правка шейдера — до первой компиляции
  patchStandard(noise, ctx.quality.level);
  void loadBrush(ctx);
  const lib = createMats(ctx),
    rig = lightRig(ctx);
  ctx.mats = lib.mats;
  ctx.scene.add(createSky(noise, ctx.quality.level));
  ctx.scene.userData.water = createWater(ctx);
  const beam = ctx.quality.level ? createBeam(ctx, noise) : null;
  return {
    update(dt, t) {
      lib.update();
      rig.update(dt, t);
      beam?.update();
    },
  };
}

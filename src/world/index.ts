import type { Ctx, Part } from '../core/types';
import { createBarge } from './barge';
import { createBridge } from './bridge';
import { createFar } from './far';
import { createQuay } from './quay';
import { createRoom } from './room';
import { createShell } from './shell';
import { createTerrain } from './terrain';
import { createTownWorld } from './town';
import { createYard } from './yard';
export { groundY, bridgeY, slope } from './ground';
export { houses } from './lots';
/** Архитектор: земля, мастерская, двор, набережная, город, холм, мост, баржа, дальний берег. */
export function createWorld(ctx: Ctx): Part {
  createTerrain(ctx);
  createRoom(ctx);
  createShell(ctx);
  createYard(ctx);
  createQuay(ctx);
  createTownWorld(ctx);
  createBridge(ctx);
  createBarge(ctx);
  const far = createFar(ctx);
  return { update: (dt, t) => far.update?.(dt, t) };
}

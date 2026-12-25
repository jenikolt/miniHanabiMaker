import * as THREE from 'three';
import type { ColorId, Ctx, MatName, Part } from '../core/types';
import { COLORS } from '../game/schema';
/** Художник. Временные материалы и свет, чтобы сцена была видна до готовности модуля. */
export function createArt(ctx: Ctx): Part {
  const cache = new Map<string, THREE.Material>(),
    make = (k: string, c: THREE.ColorRepresentation) => {
      let m = cache.get(k);
      if (!m) {
        m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
        m.name = k;
        cache.set(k, m);
      }
      return m;
    };
  ctx.mats = {
    get: (n: MatName) => make(n, new THREE.Color().setHSL(([...n].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 97) / 97, 0.25, 0.5)),
    powder: (c: ColorId) => make('powder-' + c, COLORS[c].powder),
  };
  ctx.scene.add(new THREE.HemisphereLight(0xbfd0ff, 0x5a4a3a, 2));
  return {};
}

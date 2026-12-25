// Бумаги мастерской: два атласа CanvasTexture. W — что висит на стенах, L — что лежит на столах и коробах.
import * as THREE from 'three';
import type { Ctx } from '../../core/types';
import { COLOR_IDS } from '../../game/schema';
import { drawDesk } from './papers-desk';
import { drawWalls } from './papers-walls';

export type AtlasId = 'w' | 'l';
/** Прямоугольник атласа в пикселях, начало слева вверху. */
export interface Sheet {
  a: AtlasId;
  x: number;
  y: number;
  w: number;
  h: number;
}
const SIZE = 1024,
  s = (a: AtlasId, x: number, y: number, w: number, h: number): Sheet => ({ a, x, y, w, h });
export const SHEETS = {
  // стены
  section: s('w', 0, 0, 512, 512),
  scroll: s('w', 512, 0, 150, 512),
  calendar: s('w', 664, 0, 192, 256),
  poster: s('w', 664, 258, 192, 254),
  sign: s('w', 858, 0, 100, 400),
  ofuda: s('w', 960, 0, 64, 256),
  care: s('w', 960, 258, 64, 254),
  heights: s('w', 0, 514, 384, 254),
  recipe: s('w', 0, 770, 384, 254),
  photoTeam: s('w', 386, 514, 210, 150),
  photoBurst: s('w', 386, 666, 210, 150),
  photoBoat: s('w', 386, 818, 210, 150),
  small: s('w', 598, 514, 212, 212),
  moon: s('w', 598, 728, 212, 296),
  seal: s('w', 812, 514, 212, 510),
  // столы и короба
  news: s('l', 0, 0, 512, 512),
  letter: s('l', 514, 0, 180, 250),
  envelope: s('l', 696, 0, 90, 200),
  ledger: s('l', 788, 0, 118, 200),
  notes: s('l', 908, 0, 116, 200),
  washi: s('l', 514, 252, 180, 180),
  kraft: s('l', 696, 202, 328, 230),
  page: s('l', 514, 434, 250, 180),
  postcard: s('l', 766, 434, 140, 96),
  dial: s('l', 908, 434, 116, 116),
  crate: s('l', 766, 532, 140, 82),
  melon: s('l', 908, 552, 116, 62),
  daruma: s('l', 770, 846, 200, 176),
} as const;
/** Ярлыки коробов: десять цветов, подписи партий, метки на оклеенных шарах. */
export const LABELS = COLOR_IDS.map((_, i) => s('l', i * 102, 616, 100, 126));
export const SLIPS = Array.from({ length: 8 }, (_, i) => s('l', (i % 4) * 128, 744 + Math.floor(i / 4) * 50, 126, 48));
export const MARKS = Array.from({ length: 6 }, (_, i) => s('l', i * 128, 846, 126, 126));

export class Papers {
  private tex: Record<AtlasId, THREE.CanvasTexture>;
  private mats: Record<AtlasId, THREE.Material>;
  constructor(ctx: Ctx) {
    const make = (draw: (g: CanvasRenderingContext2D) => void) => {
      const c = document.createElement('canvas');
      c.width = c.height = SIZE;
      const g = c.getContext('2d')!,
        t = new THREE.CanvasTexture(c),
        paint = () => {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, SIZE, SIZE);
          draw(g);
          t.needsUpdate = true;
        };
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      paint();
      void document.fonts?.load('40px "Yuji Syuku"', '花火').then(paint, () => {});
      return t;
    };
    this.tex = { w: make(drawWalls), l: make(drawDesk) };
    const mat = (id: AtlasId) => {
      const m = ctx.mats.get('paperWashi').clone() as THREE.MeshStandardMaterial;
      m.name = 'papers-' + id;
      m.color.set(0xffffff);
      m.map = this.tex[id];
      m.normalMap = m.roughnessMap = m.bumpMap = m.aoMap = null;
      m.roughness = 0.92;
      m.metalness = 0;
      m.alphaTest = 0.5;
      m.transparent = false;
      m.side = THREE.DoubleSide;
      return m;
    };
    this.mats = { w: mat('w'), l: mat('l') };
  }
  material(q: Sheet) {
    return this.mats[q.a];
  }
  /** Развёртка 0..1 → прямоугольник листа. */
  map(g: THREE.BufferGeometry, q: Sheet) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (q.x + 1 + uv.getX(i) * (q.w - 2)) / SIZE,
        1 - (q.y + 1 + (1 - uv.getY(i)) * (q.h - 2)) / SIZE,
      );
    return g;
  }
}

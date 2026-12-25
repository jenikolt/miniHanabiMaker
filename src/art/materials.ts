// Библиотека материалов MatName: одна таблица, общие текстуры, свечение фонарей следует за env.
import * as THREE from 'three';
import type { ColorId, Ctx, MatName, Mats } from '../core/types';
import { COLORS } from '../game/schema';
import { dress, type Look } from './shade';

interface Def extends Look {
  /** оттенок (sRGB), умножается на рисунок */ c: number;
  /** шероховатость */ r?: number;
  /** металличность */ m?: number;
  /** рисунок, метров на плитку */ map?: string;
  t?: number;
  /** нормаль, её сила и плитка */ n?: string;
  nk?: number;
  nt?: number;
  /** поворот рисунка на 90° */ rot?: boolean;
  /** свечение: цвет, сила, за чем следует */ e?: number;
  ei?: number;
  by?: 'lamp' | 'lanterns';
  /** свечение по рисунку ткани/бумаги */ emap?: string;
  two?: boolean;
  alpha?: number;
}
const wood = (c: number, r = 0.62, o: Partial<Def> = {}): Def => ({ c, r, map: 'wood', t: 0.8, n: 'wood_n', nk: 0.8, grime: 0.3, ...o });
const boards = (c: number, r: number, o: Partial<Def> = {}): Def => ({ c, r, map: 'planks', t: 1.7, n: 'planks_n', nk: 0.9, grime: 0.4, ...o });
const metal = (c: number, r: number, o: Partial<Def> = {}): Def => ({ c, r, m: 1, grime: 0.5, ...o });
const glaze = (c: number, r = 0.16): Def => ({ c, r, grime: 0.12 });
const paper = (c: number, o: Partial<Def> = {}): Def => ({ c, r: 0.9, map: 'paper', t: 0.4, n: 'paper_n', nk: 0.7, two: true, ...o });
const cloth = (c: number, o: Partial<Def> = {}): Def => ({ c, r: 0.95, map: 'cloth', t: 0.4, n: 'cloth_n', nk: 1, nt: 0.4, fuzz: 0.22, two: true, ...o });
const yukata = (map: string, t: number): Def => cloth(0xffffff, { map, t });
const fur = (c: number): Def => ({ c, r: 0.88, map: 'cloth', t: 0.035, n: 'cloth_n', nk: 0.55, nt: 0.035, fuzz: 1.1 });
const plant = (c: number, o: Partial<Def> = {}): Def => ({ c, r: 0.62, thin: 0.45, fuzz: 0.25, two: true, wet: 0.25, ...o });
const DEF: Record<MatName, Def> = {
  // дерево и постройка
  cedar: wood(0xc9b8a6, 0.6),
  cedarDark: wood(0x7d6350, 0.5),
  cypress: wood(0xece0cc, 0.58),
  plank: boards(0xb39a84, 0.5, { wet: 0.35 }),
  beam: wood(0x4c3a2f, 0.55, { t: 1.3, grime: 0.5 }),
  bamboo: { c: 0xc2a468, r: 0.38, map: 'wood', t: 0.6, grime: 0.5 },
  bambooGreen: { c: 0x6f8a45, r: 0.36, grime: 0.5 },
  plasterWall: { c: 0xf2e6cf, r: 0.95, map: 'plaster', t: 2, n: 'plaster_n', nk: 0.7, grime: 0.35 },
  earthFloor: { c: 0x9d8a72, r: 0.88, map: 'plaster', t: 1.6, n: 'plaster_n', nk: 1.5, grime: 0.8 },
  tatami: { c: 0xf4eed2, r: 0.72, map: 'tatami', t: 0.9, n: 'tatami_n', nk: 0.9, grime: 0.22 },
  tatamiEdge: cloth(0x2b3340, { fuzz: 0.1 }),
  shoji: paper(0xfffaf0, { thin: 0.75, t: 0.8 }),
  thatch: { c: 0xe0d2b8, r: 1, map: 'thatch', t: 1.2, grime: 0.4, fuzz: 0.2 },
  roofTile: { c: 0xb8bec6, r: 0.42, map: 'kawara', t: 1.08, n: 'kawara_n', nk: 1.1, grime: 0.45, wet: 0.9 },
  roofRidge: { c: 0x565b61, r: 0.4, grime: 0.5, wet: 0.9 },
  stoneWall: { c: 0xd6d2c8, r: 0.85, map: 'stonewall', t: 2.6, n: 'stonewall_n', nk: 1.2, grime: 0.5, wet: 0.6 },
  pavingStone: { c: 0xc9c4bb, r: 0.8, map: 'paving', t: 2.4, n: 'paving_n', nk: 1.1, grime: 0.35, wet: 1, puddle: true },
  gravel: { c: 0xd8d2c6, r: 0.92, map: 'gravel', t: 1.3, grime: 0.4, wet: 0.5 },
  ground: { c: 0xd2c4b0, r: 0.95, map: 'ground', t: 2.2, n: 'ground_n', nk: 1, grime: 0.5, wet: 0.5 },
  grass: { c: 0xc4cfae, r: 0.85, map: 'grass', t: 2.4, grime: 0.6, fuzz: 0.35, wet: 0.3 },
  moss: { c: 0x8fa868, r: 0.95, map: 'grass', t: 0.8, grime: 0.5, fuzz: 0.4, wet: 0.3 },
  bark: { c: 0xd8cabb, r: 0.92, map: 'bark', t: 0.8, n: 'bark_n', nk: 1.2, grime: 0.4, wet: 0.3 },
  leaf: plant(0x5d7f36),
  leafDark: plant(0x34512c),
  susuki: plant(0xc9b88a, { thin: 0.6, fuzz: 0.8, wet: 0 }),
  pine: plant(0x2d4a30, { thin: 0.2 }),
  // металл, керамика, лак
  copper: metal(0xc97a4e, 0.3, { n: 'hammer_n', nk: 0.9, nt: 0.24 }),
  iron: { c: 0x2c2c2e, r: 0.55, m: 0.6, grime: 0.7, n: 'plaster_n', nk: 0.5, nt: 0.3, wet: 0.5 },
  steel: metal(0x9a9ea2, 0.34),
  brass: metal(0xc09a4c, 0.3),
  tin: metal(0x9b9a92, 0.42),
  ceramicWhite: glaze(0xd9d4c4),
  ceramicBlue: glaze(0x2f4c78),
  ceramicBrown: glaze(0x5b3a26, 0.22),
  lacquerRed: { c: 0x8a1c14, r: 0.12, grime: 0.12, wet: 0.3 },
  lacquerBlack: { c: 0x0d0b0c, r: 0.1, grime: 0.12, wet: 0.3 },
  // бумага, ткань, шнур
  paperKraft: paper(0xb98d5c, { t: 0.5 }),
  paperWashi: paper(0xf3ead6, { thin: 0.35 }),
  paperNews: paper(0xffffff, { map: 'news', t: 0.42 }),
  paperShell: paper(0xc7a171, { t: 0.45 }),
  paste: { c: 0xe6ddc4, r: 0.22, thin: 0.3 },
  rope: { c: 0xffffff, r: 0.95, map: 'rope', t: 0.04, n: 'rope_n', nk: 1, fuzz: 0.3 },
  straw: { c: 0xe6d3a0, r: 0.9, map: 'thatch', t: 0.45, fuzz: 0.3 },
  clothIndigo: cloth(0x33496f),
  clothRed: cloth(0xa63128),
  clothWhite: cloth(0xf4efe4, { thin: 0.3 }),
  clothGrey: cloth(0x7e7b76),
  zabuton: cloth(0x74323a),
  // люди и звери
  skin: { c: 0xd9a98a, r: 0.55, fuzz: 0.35 },
  hair: { c: 0x15100f, r: 0.34, fuzz: 0.25 },
  yukataA: yukata('yukata_a', 0.34),
  yukataB: yukata('yukata_b', 0.46),
  yukataC: yukata('yukata_c', 0.42),
  yukataD: yukata('yukata_d', 0.4),
  catWhite: fur(0xf0e7da),
  catBlack: fur(0x1c1817),
  catGinger: fur(0xc37c3c),
  catEye: { c: 0xb9b23c, r: 0.05, eye: true },
  // прочее
  charge: { c: 0x3a3732, r: 1 },
  glass: { c: 0xdfeee8, r: 0.05, alpha: 0.22 },
  glassFrost: { c: 0xe8efe9, r: 0.4, alpha: 0.75, thin: 0.6 },
  mortar: { c: 0x3a3d40, r: 0.45, m: 0.8, grime: 0.7, wet: 0.6 },
  sandbag: cloth(0xa39474, { fuzz: 0.1 }),
  rubber: { c: 0x1b1b1c, r: 0.7 },
  hullWood: boards(0x6d5a4a, 0.5, { wet: 0.8 }),
  foodA: { c: 0xc8402c, r: 0.2, thin: 0.2 },
  foodB: { c: 0xe3c27a, r: 0.45 },
  // светящееся
  glowLamp: { c: 0xfff0d8, r: 0.3, e: 0xffb561, ei: 5.5, by: 'lamp' },
  glowLantern: { c: 0xf6e2c4, r: 0.8, e: 0xff8a36, ei: 1.75, by: 'lanterns', emap: 'paper', map: 'paper', t: 0.4, thin: 0.5, two: true },
  glowLanternRed: { c: 0xc23224, r: 0.7, e: 0xff2412, ei: 1.5, by: 'lanterns', emap: 'paper', map: 'paper', t: 0.4, thin: 0.4, two: true },
  glowWindow: { c: 0xd8cdb6, r: 0.7, e: 0xffa04a, ei: 0.95, by: 'lanterns', windows: true, thin: 0.3 },
  ember: { c: 0x301008, r: 0.9, e: 0xff4a12, ei: 3 },
};
export function createMats(ctx: Ctx): { mats: Mats; update(): void } {
  const cache = new Map<string, THREE.MeshStandardMaterial>(),
    tex = new Map<string, THREE.Texture | null>(),
    glow = { lamp: [] as [THREE.MeshStandardMaterial, number][], lanterns: [] as [THREE.MeshStandardMaterial, number][] };
  const texture = (name: string, t: number, color: boolean, rot = false) => {
    const key = [name, t, rot].join('|');
    if (!tex.has(key)) {
      const src = ctx.assets.texture(name),
        c = src ? src.clone() : null;
      if (!src) console.warn('Нет текстуры', name);
      if (c) {
        c.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        c.wrapS = c.wrapT = THREE.RepeatWrapping;
        c.repeat.set(1 / t, 1 / t);
        if (rot) c.rotation = Math.PI / 2;
        c.anisotropy = ctx.quality.level > 1 ? 8 : 4;
        c.needsUpdate = true;
      }
      tex.set(key, c);
    }
    return tex.get(key)!;
  };
  const make = (name: string, d: Def) => {
    const m = new THREE.MeshStandardMaterial({ color: d.c, roughness: d.r ?? 0.8, metalness: d.m ?? 0 });
    m.name = name;
    if (d.map) m.map = texture(d.map, d.t ?? 1, true, d.rot);
    if (d.n && ctx.quality.level) {
      m.normalMap = texture(d.n, d.nt ?? d.t ?? 1, false, d.rot);
      m.normalScale.setScalar(d.nk ?? 1);
    }
    if (d.two) m.side = THREE.DoubleSide;
    if (d.alpha) {
      m.transparent = true;
      m.opacity = d.alpha;
      m.depthWrite = false;
    }
    if (d.e !== undefined) {
      m.emissive.set(d.e);
      m.emissiveIntensity = d.by ? 0 : (d.ei ?? 1);
      if (d.emap) m.emissiveMap = texture(d.emap, d.t ?? 1, true);
      if (d.by) glow[d.by].push([m, d.ei ?? 1]);
    }
    const { wet, puddle, grime, thin, fuzz, windows, eye } = d;
    return dress(m, { wet, puddle: puddle && ctx.quality.level > 0, grime, thin, fuzz, windows, eye }, c => {
      if (d.by) glow[d.by].push([c, d.ei ?? 1]);
    });
  };
  const get = (key: string, d: () => Def | undefined) => {
    let m = cache.get(key);
    if (!m) {
      const def = d();
      if (!def) console.warn('Нет материала', key);
      cache.set(key, (m = make(key, def ?? DEF.cedar)));
    }
    return m;
  };
  return {
    mats: {
      get: n => get(n, () => DEF[n]),
      powder: (c: ColorId) => get('powder-' + c, () => ({ c: new THREE.Color(COLORS[c].powder).getHex(), r: 1, n: 'plaster_n', nk: 0.8, nt: 0.16 })),
    },
    update() {
      const { lamp, lanterns } = ctx.env;
      for (const [m, k] of glow.lamp) m.emissiveIntensity = k * lamp;
      for (const [m, k] of glow.lanterns) m.emissiveIntensity = k * lanterns;
    },
  };
}

// Следы работы: просыпанный порошок, капли клейстера, обрезки бумаги, укатившиеся звёзды.
import * as THREE from 'three';
import { ANCHORS } from '../../core/layout';
import type { ColorId } from '../../core/types';
import { COLORS } from '../../game/schema';
import { rnd } from './brush';
import { DY } from './doma';
import type { Kit, V3 } from './kit';
import { SHEETS } from './papers';
import type { StarField } from './shells';

const CELLS = 4;
/** Прозрачный атлас пятен 4×4: щепоть, пыль, капли, натёртость (по строкам). Цвет — вершинный. */
function stains() {
  const c = document.createElement('canvas'),
    q = 128;
  c.width = c.height = q * CELLS;
  const g = c.getContext('2d')!;
  for (let i = 0; i < CELLS * CELLS; i++) {
    const cx = ((i % CELLS) + 0.5) * q,
      cy = (Math.floor(i / CELLS) + 0.5) * q,
      kind = Math.floor(i / CELLS);
    g.save();
    g.beginPath();
    g.rect(cx - q / 2 + 1, cy - q / 2 + 1, q - 2, q - 2);
    g.clip();
    g.fillStyle = '#fff';
    if (kind < 2)
      for (let n = 0; n < (kind ? 1500 : 900); n++) {
        const a = rnd() * 6.283,
          r = Math.pow(rnd(), kind ? 0.8 : 1.5) * q * 0.34,
          e = Math.max(0, 1 - r / (q * 0.36));
        g.globalAlpha = (kind ? 0.14 : 0.3) * (0.25 + e);
        g.beginPath();
        g.arc(cx + Math.cos(a) * r * (1 + 0.35 * Math.sin(i)), cy + Math.sin(a) * r * 0.8, 0.6 + rnd() * (kind ? 1.6 : 2.4) * e, 0, 7);
        g.fill();
      }
    else if (kind === 2)
      for (let n = 0; n < 9; n++) {
        const r = (0.02 + rnd() * rnd() * 0.1) * q;
        g.globalAlpha = 0.5;
        g.beginPath();
        g.ellipse(cx + (rnd() - 0.5) * q * 0.74, cy + (rnd() - 0.5) * q * 0.74, r, r * (0.7 + rnd() * 0.5), rnd() * 3, 0, 7);
        g.fill();
      }
    else {
      const w = g.createRadialGradient(cx, cy, 0, cx, cy, q * 0.48);
      w.addColorStop(0, 'rgba(255,255,255,.4)');
      w.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = w;
      g.fillRect(cx - q / 2, cy - q / 2, q, q);
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function traces(k: Kit, stars: StarField) {
  const mat = k.ctx.mats.get('paste').clone() as THREE.MeshStandardMaterial;
  mat.name = 'decor-traces';
  mat.color?.set(0xffffff);
  mat.map = stains();
  mat.normalMap = mat.roughnessMap = mat.bumpMap = mat.aoMap = null;
  mat.roughness = 1;
  mat.vertexColors = mat.transparent = mat.polygonOffset = true;
  mat.depthWrite = false;
  mat.polygonOffsetFactor = mat.polygonOffsetUnits = -2;
  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    col: number[] = [];
  /** kind: 0 щепоть, 1 пыль, 2 капли, 3 натёртость. */
  const put = (p: V3, w: number, kind: number, c: string) => {
    const n = kind * CELLS + Math.floor(k.rnd() * CELLS),
      an = k.rnd() * 6.28,
      cs = Math.cos(an) * w * 0.5,
      sn = Math.sin(an) * w * 0.5,
      u0 = (n % CELLS) / CELLS,
      v0 = 1 - (Math.floor(n / CELLS) + 1) / CELLS,
      q = new THREE.Color(c);
    for (const [s, t] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) {
      pos.push(p[0] + s * cs - t * sn, p[1], p[2] + s * sn + t * cs);
      nor.push(0, 1, 0);
      uv.push(u0 + (s * 0.5 + 0.5) / CELLS, v0 + (0.5 + t * 0.5) / CELLS);
      col.push(q.r, q.g, q.b);
    }
  };
  // земляной пол вокруг таза: цвета последних накаток
  const [px, , pz] = ANCHORS.pan,
    [bx, , bz] = ANCHORS.ball,
    [cx, , cz] = ANCHORS.bowl,
    cs: ColorId[] = ['red', 'gold', 'silver', 'blue', 'green', 'gold', 'violet'];
  for (let i = 0; i < 22; i++) {
    const a = 0.4 + k.rnd() * 5.4,
      r = 0.42 + k.rnd() * 0.75;
    put([px + Math.cos(a) * r, DY + 0.006, pz + 0.15 + Math.sin(a) * r], 0.16 + k.rnd() * 0.34, i % 3 ? 0 : 1, COLORS[cs[i % cs.length]].powder);
  }
  for (let i = 0; i < 6; i++) put([-3.2 + k.j(0.12), DY + 0.006, -2.3 + i * 0.24], 0.3, 0, COLORS[cs[i]].powder);
  // клейстер у стола оклейки, пыль заряда у стола укладки, порошок у поддонов веранды
  for (let i = 0; i < 6; i++) put([bx + k.j(0.3), 0.3625, bz + k.j(0.2)], 0.16, 2, '#efe6cf');
  for (let i = 0; i < 5; i++) put([bx + k.j(0.5), 0.0075, bz + 0.45 + k.j(0.2)], 0.22, 2, '#e6dcc2');
  for (let i = 0; i < 6; i++) put([cx + k.j(0.42), 0.3625, cz + k.j(0.28)], 0.2 + k.rnd() * 0.12, i % 2, '#3a332c');
  for (let i = 0; i < 6; i++) put([1 + k.j(0.8), 0.003, -3.72 + k.j(0.45)], 0.26, 0, COLORS[cs[i]].powder);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  k.mesh(g, mat, [0, 0, 0], [0, 0, 0], undefined, false).renderOrder = 1;
  // обрезки бумаги: у стола оклейки и у рулонов
  for (let i = 0; i < 26; i++) {
    const near = i < 17,
      x = near ? bx + k.j(0.62) : -0.6 + k.j(0.45),
      z = near ? bz + (k.rnd() < 0.5 ? 0.42 + k.rnd() * 0.3 : -0.42 - k.rnd() * 0.3) : 2.2 + k.j(0.2),
      w = 0.025 + k.rnd() * 0.035;
    k.sheet(i % 4 ? SHEETS.kraft : SHEETS.washi, w, 0.03 + k.rnd() * 0.09, [x, 0.0075 + (i % 5) * 0.0004, z], [-Math.PI / 2, k.rnd() * 6, 0], undefined, i % 3 ? 0 : 0.006);
  }
  for (const [x, y, z, c] of [
    [1.02, 0.36, 0.24, 'red'],
    [1.7, 0.36, 0.22, 'gold'],
    [0.72, 0, -0.32, 'red'],
    [1.96, 0, -0.42, 'silver'],
    [-1.98, DY, 0.62, 'gold'],
    [-3.12, DY, 0.3, 'red'],
    [-2.05, DY, -0.86, 'silver'],
    [0.02, 0, -3.4, 'gold'],
    [1.9, 0, -3.35, 'green'],
  ] as const)
    stars.one([x, y, z], 0.0105, c);
}

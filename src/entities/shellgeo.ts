// Бумажный шар: половинки, соломенное кольцо, рисунок бумажных полос, лента, шнур, фитиль, бирка.
import * as THREE from 'three';
import type { ColorId, Ctx, Shell, TailId } from '../core/types';
import { COLORS } from '../game/schema';
import { BRUSH, TAU, lathe, merge, mesh, noise3, own, rng, sign } from './kit';
export const RIN = 0.158,
  ROUT = 0.166,
  RBALL = 0.155;
/** Половинка: край в y = 0, дно внизу. */
export function halfGeo(seg = 64) {
  const pts: [number, number][] = [],
    n = 20;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push([Math.sin(a) * ROUT, -Math.cos(a) * ROUT]);
  }
  pts.push([ROUT - 0.0015, 0.0022], [RIN + 0.0015, 0.0022]);
  for (let i = n; i >= 0; i--) {
    const a = (i / n) * (Math.PI / 2);
    pts.push([Math.sin(a) * RIN, -Math.cos(a) * RIN]);
  }
  return lathe(pts, seg);
}
/** Соломенный жгут кольцом, перевязанный шнуром. r — радиус середины жгута, основание y = 0. */
export function strawRing(ctx: Ctx, r: number, w: number) {
  const g = new THREE.Group(),
    t = new THREE.TorusGeometry(r, w, 14, 72).rotateX(Math.PI / 2),
    p = t.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      d = Math.hypot(x, z),
      b = Math.atan2(y, d - r),
      k = 1 + 0.07 * Math.sin(b * 7 + a * 26) + (noise3(x * 90 + 50, y * 90 + 50, z * 90 + 50) - 0.5) * 0.2,
      q = r + (d - r) * k;
    p.setXYZ(i, Math.cos(a) * q, y * k * 0.85 + w * 0.82, Math.sin(a) * q);
  }
  t.computeVertexNormals();
  g.add(mesh(t, ctx.mats.get('straw')));
  const ties: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    ties.push(
      new THREE.TorusGeometry(w * 1.02, 0.0028, 6, 18)
        .rotateZ(0)
        .rotateY(Math.PI)
        .scale(1, 0.88, 1)
        .translate(r, w * 0.82, 0)
        .rotateY(a),
    );
  }
  g.add(mesh(merge(ties), ctx.mats.get('rope'), false));
  return g;
}
let wrapTex: THREE.CanvasTexture | null = null;
/** Рисунок оклеенного шара: полосы крафта внахлёст (для готовых шаров на полке). */
export function wrapTexture() {
  if (wrapTex) return wrapTex;
  const R = rng(31);
  wrapTex = sign(1024, 512, c => {
    c.fillStyle = '#d9c497';
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 260; i++) {
      const x = R() * 1024,
        y = R() * 512,
        l = 150 + R() * 90,
        h = 40 + R() * 12,
        t = R();
      for (const ox of [0, -1024, 1024]) {
        c.save();
        c.translate(x + ox, y);
        c.rotate(((i % 3) - 1) * 0.95 + (R() - 0.5) * 0);
        c.shadowColor = 'rgba(80,54,26,.5)';
        c.shadowBlur = 5;
        c.shadowOffsetY = 2;
        c.fillStyle = `hsl(${36 + t * 6} ${42 + t * 12}% ${69 + t * 11}%)`;
        c.fillRect(-l / 2, -h / 2, l, h);
        c.restore();
      }
    }
    c.globalAlpha = 0.06;
    for (let i = 0; i < 2600; i++) {
      c.strokeStyle = i % 2 ? '#3b2510' : '#fff3d8';
      c.beginPath();
      const x = R() * 1024,
        y = R() * 512;
      c.moveTo(x, y);
      c.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 12);
      c.stroke();
    }
    c.globalAlpha = 1;
  });
  wrapTex.wrapS = THREE.RepeatWrapping;
  return wrapTex;
}
let wrapMat: THREE.MeshStandardMaterial | null = null;
export function wrapMaterial(ctx: Ctx) {
  if (!wrapMat) {
    wrapMat = own(ctx, 'paperShell', { map: wrapTexture(), roughness: 0.72 });
    wrapMat.color.set(0xffffff);
  }
  return wrapMat;
}
/** Бирка с именем: сверху знак цвета, ниже имя, при нужде в две строки. */
function tagTexture(name: string, c: ColorId) {
  return sign(256, 384, g => {
    g.fillStyle = '#efe3c8';
    g.fillRect(0, 0, 256, 384);
    g.strokeStyle = COLORS[c].hex;
    g.globalAlpha = 0.75;
    g.lineWidth = 8;
    g.strokeRect(14, 14, 228, 356);
    g.globalAlpha = 1;
    g.fillStyle = '#20180f';
    g.beginPath();
    g.arc(128, 38, 9, 0, TAU);
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `120px ${BRUSH}`;
    g.fillText(COLORS[c].kanji, 128, 124);
    const words = name.trim().split(/\s+/),
      rows: string[] = [];
    let size = 52;
    const font = () => (g.font = `600 ${size}px Philosopher, "Yuji Syuku", Georgia, serif`);
    for (; size > 20; size -= 4) {
      font();
      rows.length = 0;
      for (const w of words) {
        const last = rows[rows.length - 1];
        if (last && g.measureText(last + ' ' + w).width < 208) rows[rows.length - 1] = last + ' ' + w;
        else rows.push(w);
      }
      if (rows.length * size * 1.08 < 160 && rows.every(r => g.measureText(r).width < 212)) break;
    }
    rows.forEach((r, i) => g.fillText(r, 128, 276 + (i - (rows.length - 1) / 2) * size * 1.08, 216));
  });
}
export interface Dress {
  root: THREE.Group;
  band: THREE.Mesh;
  cord: THREE.Object3D;
  tail: THREE.Object3D;
  tag: THREE.Group;
  dispose(): void;
}
/** Убранство готового шара радиусом R (центр в нуле): лента крест-накрест, петля из шнура, фитиль, хвост, бирка. */
export function dress(ctx: Ctx, shell: Pick<Shell, 'name' | 'ribbon' | 'tail'>, R = RBALL): Dress {
  const root = new THREE.Group(),
    made: { dispose(): void }[] = [],
    r = R * 1.012;
  // лента: два пояса через полюс и один по середине
  const bands = [0, Math.PI / 2].map(a => new THREE.CylinderGeometry(r, r, 0.02, 72, 1, true).rotateX(Math.PI / 2).rotateY(a));
  const bg = merge(bands);
  const bm = own(ctx, 'clothRed', { side: THREE.DoubleSide, roughness: 0.55 });
  bm.map = null;
  bm.color.set(COLORS[shell.ribbon].hex).lerp(new THREE.Color(COLORS[shell.ribbon].powder), shell.ribbon === 'silver' ? 0.2 : 0.42);
  const band = mesh(bg, bm, false);
  root.add(band);
  made.push(bg, bm);
  // шнур: обвязка и петля (за неё шар опускают в мортиру)
  const cord = new THREE.Group(),
    cg = merge([
      new THREE.TorusGeometry(r + 0.002, 0.0035, 6, 80).rotateX(Math.PI / 2),
      new THREE.TorusGeometry(r * 0.38, 0.0035, 6, 40).rotateX(Math.PI / 2).translate(0, r * 0.93, 0),
      new THREE.TorusGeometry(0.027, 0.0042, 8, 26, Math.PI * 1.15).rotateZ(-0.24).translate(0, r + 0.012, 0),
      new THREE.SphereGeometry(0.0125, 12, 8).scale(1.3, 0.75, 1).translate(0, r + 0.004, 0),
    ]);
  cord.add(mesh(cg, ctx.mats.get('rope'), false));
  root.add(cord);
  made.push(cg);
  const t = tailGeo(shell.tail, R),
    tail = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(
      [
        [0.03, R * 0.985, 0.022],
        [0.045, R * 1.09, 0.035],
        [0.075, R * 1.1, 0.07],
        [0.085, R * 0.97, 0.098],
        [0.078, R * 0.82, 0.118],
      ].map(p => new THREE.Vector3(...p)),
    ),
    fg = new THREE.TubeGeometry(curve, 26, 0.0036, 7);
  tail.add(mesh(fg, ctx.mats.get('paperWashi'), false));
  made.push(fg);
  if (t) {
    tail.add(mesh(t, ctx.mats.get(shell.tail === 'whistle' ? 'bamboo' : 'paperKraft'), false));
    made.push(t);
  }
  root.add(tail);
  const tag = new THREE.Group(),
    tex = tagTexture(shell.name, shell.ribbon),
    tm = own(ctx, 'paperWashi', { side: THREE.DoubleSide, roughness: 0.85 });
  tm.map = tex;
  tm.name = 'tag';
  tm.color.set(0xffffff);
  const tg = new THREE.PlaneGeometry(0.074, 0.111, 1, 6),
    p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -Math.pow((0.0555 - p.getY(i)) / 0.111, 2) * 0.009);
  tg.computeVertexNormals();
  tg.translate(0, -0.07, 0);
  tag.add(mesh(tg, tm, false));
  const sg = new THREE.CylinderGeometry(0.0013, 0.0013, 0.022, 5).translate(0, -0.007, 0);
  tag.add(mesh(sg, ctx.mats.get('rope'), false));
  tag.position.set(0.012, R * 0.02, R * 1.045);
  tag.rotation.x = 0.1;
  root.add(tag);
  made.push(tex, tm, tg, sg);
  return { root, band, cord, tail, tag, dispose: () => made.forEach(m => m.dispose()) };
}
/** Хвосты подъёма: трубочки, привязанные к маковке. */
function tailGeo(t: TailId, R: number) {
  if (t === 'none') return null;
  const l: THREE.BufferGeometry[] = [],
    n = t === 'flowers' ? 5 : t === 'gold' ? 3 : t === 'silver' ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i - (n - 1) / 2) * 0.62,
      w = t === 'flowers' ? 0.013 : 0.009,
      h = t === 'flowers' ? 0.03 : 0.058;
    l.push(
      new THREE.CylinderGeometry(w, w, h, 14)
        .rotateX(-0.25)
        .translate(0, R * 0.93, R * 0.42)
        .rotateY(a),
    );
  }
  return merge(l);
}

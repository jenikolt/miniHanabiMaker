// Шары и звёзды — главный товар мастерской: оклеенные шары с хвостиком, половинки, россыпи звёзд на поддонах.
import * as THREE from 'three';
import type { ColorId } from '../../core/types';
import { COLORS } from '../../game/schema';
import { Kit, type V3, seeded } from './kit';
import { MARKS } from './papers';

/** Оклеенный шар радиуса 1: внахлёст лежащие полосы (гребни по меридианам), вверху скрученный бумажный хвостик, как у луковицы. */
function wrapped(seed: number, seg: number) {
  const rnd = seeded(seed),
    g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)),
    p = g.attributes.position,
    ribs = 7 + Math.floor(rnd() * 3),
    ph = rnd() * 6,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x),
      side = Math.sqrt(Math.max(0, 1 - v.y * v.y)),
      ridge = Math.pow(0.5 + 0.5 * Math.cos(a * ribs + ph + v.y * 1.4), 6) * 0.014 * side,
      lump = Math.sin(a * 3 + v.y * 4 + ph) * 0.006;
    let k = 1 + ridge + lump,
      up = 0;
    // перетяжка к хвостику
    if (v.y > 0.93) up = Math.pow((v.y - 0.93) / 0.07, 2) * 0.1;
    k = Math.min(k, 1.03);
    p.setXYZ(i, v.x * k, v.y * k + up, v.z * k);
  }
  g.computeVertexNormals();
  // сварить шов на стыке развёртки: одинаковые нормали по краям
  const n = g.attributes.normal,
    row = seg + 1;
  for (let j = 0; j < p.count / row; j++) {
    const a = j * row,
      b = a + seg;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}
export class Shells {
  private balls: THREE.BufferGeometry[];
  private small: THREE.BufferGeometry[];
  private tail: THREE.BufferGeometry;
  constructor(private k: Kit) {
    this.balls = [11, 23, 37].map(s => wrapped(s, 26));
    this.small = [41, 53].map(s => wrapped(s, 14));
    const t = new THREE.CylinderGeometry(0.035, 0.1, 0.3, 6, 3, true).translate(0, 0.13, 0),
      p = t.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        q = Math.max(0, y) / 0.28;
      p.setXYZ(i, p.getX(i) * (1 + q * 1.1) + q * q * 0.09, y, p.getZ(i) * (1 - q * 0.75)); // скручен и сплющен
    }
    t.computeVertexNormals();
    this.tail = t;
  }
  /** Шар: p — нижняя точка. lie — завален набок. Метка красной кистью на стороне mark (угол) или без неё. */
  ball(r: number, p: V3, parent?: THREE.Object3D, o: { mark?: number; lie?: number; yaw?: number; mat?: 'paperKraft' | 'paperShell' } = {}) {
    const k = this.k,
      set = r < 0.06 ? this.small : this.balls,
      g = k.at(p[0], p[1] + r, p[2], o.yaw ?? k.rnd() * 6.28, parent),
      body = k.at(0, 0, 0, 0, g);
    body.rotation.z = o.lie ?? k.j(0.18);
    const src = set[Math.floor(k.rnd() * set.length)].clone(),
      uv = src.attributes.uv,
      du = k.rnd() * 2;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.28 * r + du, uv.getY(i) * 3.14 * r + du);
    src.scale(r, r, r);
    k.mesh(src, o.mat ?? 'paperKraft', [0, 0, 0], [0, 0, 0], body);
    k.mesh(this.tail.clone().scale(r, r, r), o.mat ?? 'paperKraft', [0, r * 1.02, 0], [0, k.rnd() * 6, 0], body);
    if (o.mark !== undefined) {
      const s = 0.62,
        patch = new THREE.SphereGeometry(r * 1.032, 8, 6, Math.PI / 2 - s, s * 2, Math.PI / 2 - s * 0.9, s * 1.8),
        q = MARKS[Math.floor(k.rnd() * MARKS.length)];
      k.paper.map(patch, q);
      // мировое направление метки = mark; поворот самого шара вычитаем
      k.mesh(patch, k.paper.material(q), [0, 0, 0], [0, o.mark - g.rotation.y, 0], g, false);
    }
    return g;
  }
  /** Половинка из прессованной бумаги краем вверх (up) или куполом вверх. p — точка опоры. */
  half(r: number, p: V3, parent?: THREE.Object3D, up = false, tilt: V3 = [0, 0, 0]) {
    const w = r * 0.07,
      pr: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pr.push([Math.sin(a) * r, r - Math.cos(a) * r]);
    }
    for (let i = 8; i >= 0; i--) {
      const a = (i / 8) * (Math.PI / 2);
      pr.push([Math.sin(a) * (r - w), r - Math.cos(a) * (r - w)]);
    }
    const g = this.k.at(...p, this.k.rnd() * 6, parent);
    g.rotation.set(...tilt);
    const m = this.k.lathe(pr, 'paperShell', up ? [0, 0, 0] : [0, r, 0], g, up ? [0, 0, 0] : [Math.PI, 0, 0], 22),
      uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 6, uv.getY(i) * r * 3);
    return g;
  }
  /** Соломенное кольцо-подставка. */
  straw(r: number, p: V3, parent?: THREE.Object3D) {
    const t = r * 0.16;
    this.k.ring(r * 0.62, t, 'straw', [p[0], p[1] + t, p[2]], parent, [Math.PI / 2, 0, 0], 18);
  }
}
/** Лёгкий наклон ±0.25, у каждой звезды свой. */
const k0 = (i: number, q: number) => Math.sin(i * q) * 0.25;
/** Верх шарика: вершина, пояс и юбка ниже экватора; нормали гладкие. */
function dome() {
  const p: number[] = [],
    v = (lat: number, i: number) => [Math.cos(lat) * Math.cos(i * 1.2566), Math.sin(lat), Math.cos(lat) * Math.sin(i * 1.2566)],
    a = 0.62,
    b = -0.35;
  for (let i = 0; i < 5; i++) {
    const h = i + 0.5;
    p.push(0, 1, 0, ...v(a, i + 1), ...v(a, i));
    p.push(...v(a, i), ...v(a, i + 1), ...v(b, h));
    p.push(...v(b, h), ...v(a, i + 1), ...v(b, h + 1));
  }
  const g = new THREE.BufferGeometry(),
    at = new THREE.Float32BufferAttribute(p, 3);
  g.setAttribute('position', at);
  g.setAttribute('normal', at.clone());
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  return g;
}
/** Россыпь звёзд: одна InstancedMesh на область, цвет у каждой свой. */
export class StarField {
  private at: { x: number; y: number; z: number; r: number; c: ColorId; d: number }[] = [];
  constructor(private k: Kit) {}
  /** Слой звёзд в прямоугольнике w×d (местные оси узла g), верхняя видимая корка. fill 0..1 — плотность. */
  bed(g: THREE.Object3D, w: number, d: number, y: number, r: number, c: ColorId, fill = 1, front = d) {
    const nx = Math.floor(w / (r * 2.12)),
      nz = Math.floor(Math.min(front, d) / (r * 1.84)),
      v = new THREE.Vector3();
    g.updateWorldMatrix(true, false);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        if (this.k.rnd() > fill) continue;
        const s = r * (0.9 + this.k.rnd() * 0.16);
        v.set(
          (i + 0.5 + (j % 2) * 0.5 - nx / 2 - 0.25) * r * 2.12 + this.k.j(r * 0.3),
          y + s,
          d / 2 - (j + 0.5) * r * 1.84 + this.k.j(r * 0.3),
        );
        g.localToWorld(v);
        this.at.push({ x: v.x, y: v.y, z: v.z, r: s, c, d: 0.82 + this.k.rnd() * 0.3 });
      }
  }
  one(p: V3, r: number, c: ColorId) {
    this.at.push({ x: p[0], y: p[1] + r, z: p[2], r, c, d: 0.9 + this.k.rnd() * 0.2 });
  }
  /** Собрать сетку: вызывать один раз, когда всё расставлено. */
  build() {
    if (!this.at.length) return;
    // полушарие из 15 граней: низ звезды всё равно закрыт поддоном
    const mat = this.k.ctx.mats.powder('silver').clone() as THREE.MeshStandardMaterial;
    mat.name = 'decor-stars';
    mat.color?.set(0xffffff);
    const geo = dome(),
      m = new THREE.InstancedMesh(geo, mat, this.at.length),
      mx = new THREE.Matrix4(),
      col = new THREE.Color();
    this.at.forEach((s, i) => {
      mx.makeRotationFromEuler(new THREE.Euler(k0(i, 1.7), i * 2.3, k0(i, 2.9))).scale(new THREE.Vector3(s.r * 1.08, s.r * 1.08, s.r * 1.08));
      mx.setPosition(s.x, s.y, s.z);
      m.setMatrixAt(i, mx);
      m.setColorAt(i, col.set(COLORS[s.c].powder).multiplyScalar(s.d));
    });
    m.castShadow = false;
    m.receiveShadow = true;
    m.name = 'decor-stars';
    m.computeBoundingSphere();
    this.k.ctx.group(this.k.area).add(m);
    return this.at.length;
  }
}

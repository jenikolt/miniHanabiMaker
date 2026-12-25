// Река: плывущие лодки с фонарями и бумажные фонарики торо. Норэн и фурин на ветру.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { RIVER } from '../core/layout';
import { DOOR } from '../world/room';
import { slim } from './slim';
import { TAU, merge, mesh, own, rng, smooth } from './kit';
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3();
export class River {
  private boats: THREE.InstancedMesh[] = [];
  private trips = [
    { x: -64, z: -52, v: 0.55, s: 1 },
    { x: 34, z: -118, v: -0.6, s: 1.1 },
    { x: -120, z: -96, v: 0.7, s: 1.05 },
    { x: 92, z: -150, v: -0.5, s: 1.1 },
    { x: -30, z: -160, v: 0.42, s: 0.95 },
    { x: 170, z: -60, v: -0.65, s: 1 },
    { x: -190, z: -140, v: 0.6, s: 1 },
  ];
  private toro: THREE.InstancedMesh;
  private float: { x: number; z: number; v: number; f: number }[] = [];
  constructor(private ctx: Ctx) {
    const g = ctx.group('river'),
      src = ctx.assets.has('boat_far') ? ctx.assets.model('boat_far') : this.boat();
    src.updateMatrixWorld(true);
    src.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const im = new THREE.InstancedMesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material, this.trips.length);
      im.frustumCulled = false;
      this.boats.push(im);
      g.add(im);
    });
    const r = rng(61),
      count = ctx.quality.level ? 44 : 22;
    for (let i = 0; i < count; i++)
      this.float.push({ x: -110 + r() * 150, z: RIVER.z1 - 3 - r() * r() * 42, v: 0.16 + r() * 0.16, f: r() });
    // бумажный фонарик на дощечке
    const box = new THREE.CylinderGeometry(0.155, 0.13, 0.34, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.2, 0);
    this.toro = new THREE.InstancedMesh(box, own(ctx, 'glowLantern'), count);
    this.toro.frustumCulled = this.toro.visible = false;
    g.add(this.toro);
  }
  /** Лодка с навесом и рядом красных фонарей. */
  private boat() {
    const g = new THREE.Group(),
      m = this.ctx.mats,
      hull = new THREE.BoxGeometry(8, 0.8, 2, 14, 2, 4),
      p = hull.attributes.position,
      wood: THREE.BufferGeometry[] = [
        new THREE.BoxGeometry(5.6, 0.1, 2.3).translate(0, 2.15, 0),
        new THREE.BoxGeometry(5, 0.12, 1.3).translate(0, 2.25, 0),
      ],
      lamps: THREE.BufferGeometry[] = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 4,
        k = 1 - Math.abs(x) ** 3 * 0.75;
      p.setZ(i, p.getZ(i) * k * (p.getY(i) < 0 ? 0.75 : 1));
      p.setY(i, p.getY(i) + 0.2 + Math.abs(x) ** 3 * 0.45);
    }
    hull.computeVertexNormals();
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1]) wood.push(new THREE.BoxGeometry(0.07, 1.7, 0.07).translate(-2.5 + i * 1.25, 1.3, s * 0.95));
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) lamps.push(new THREE.SphereGeometry(0.17, 8, 6).translate(-2.6 + i * 0.65, 1.9, s * 1.12));
    // сидящие под навесом: тёмные силуэты
    for (let i = 0; i < 6; i++) wood.push(new THREE.CapsuleGeometry(0.22, 0.5, 3, 7).translate(-2.2 + i * 0.85, 0.95, i % 2 ? 0.45 : -0.4));
    g.add(mesh(hull, m.get('hullWood')), mesh(merge(wood), m.get('cedarDark')), mesh(merge(lamps), m.get('glowLanternRed')));
    return g;
  }
  update(dt: number, t: number) {
    for (let i = 0; i < this.trips.length; i++) {
      const b = this.trips[i];
      b.x += b.v * dt;
      if (b.x > 250) b.x = -250;
      if (b.x < -250) b.x = 250;
      // лодки обходят баржу плавной дугой
      const near = Math.exp(-(((b.x + 20) / 45) ** 2)),
        z = b.z + near * (b.z < -130 ? 26 : 0) + Math.sin(b.x * 0.03 + i) * 2.5;
      E.set(Math.sin(t * 0.8 + i * 2) * 0.018, b.v > 0 ? 0 : Math.PI, Math.sin(t * 0.6 + i) * 0.009, 'YXZ');
      M.compose(P.set(b.x, RIVER.y + Math.sin(t * 0.9 + i * 3) * 0.035, z), Q.setFromEuler(E), S.setScalar(b.s));
      for (const q of this.boats) q.setMatrixAt(i, M);
    }
    for (const q of this.boats) q.instanceMatrix.needsUpdate = true;
    const on = smooth(0.6, 0.85, this.ctx.env.night);
    this.toro.visible = on > 0.02;
    if (!this.toro.visible) return;
    for (let i = 0; i < this.float.length; i++) {
      const b = this.float[i],
        e = Math.sin(t * 1.1 + b.f * TAU) * 0.03;
      b.x += b.v * dt;
      if (b.x > 60) b.x = -110;
      E.set(e, b.f * 6 + t * 0.04, -e);
      P.set(b.x, RIVER.y - 0.02 + Math.sin(t * 1.3 + b.f * 9) * 0.02, b.z + Math.sin(b.x * 0.11 + b.f * 5) * 0.8);
      this.toro.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.setScalar(on)));
    }
    this.toro.instanceMatrix.needsUpdate = true;
  }
}
interface Hung {
  o: THREE.Object3D;
  q: THREE.Quaternion;
  f: number;
}
/** Ткань и стекло на ветру: норэн в южной двери и фурин под навесом веранды. */
export class Wind {
  private cloth: Hung[] = [];
  private tail: Hung | null = null;
  private chime: THREE.Object3D | null = null;
  private e = new THREE.Euler();
  private q = new THREE.Quaternion();
  constructor(private ctx: Ctx) {
    const area = ctx.group('workshop'),
      hang = (g: THREE.Object3D, n: string, f: number): Hung | null => {
        const o = g.getObjectByName(n);
        return o ? { o, q: o.quaternion.clone(), f } : null;
      };
    if (ctx.assets.has('noren')) {
      const g = slim(ctx, ctx.assets.model('noren'), 'clothIndigo', { joints: ['n1', 'n2', 'n3', 'n4'] });
      g.name = 'noren';
      g.userData.dynamic = true;
      g.position.set((DOOR.x0 + DOOR.x1) / 2, DOOR.y1 - 1.08, 2.93);
      g.scale.x = (DOOR.x1 - DOOR.x0) / 1.52;
      area.add(g);
      for (let i = 1; i <= 4; i++) {
        const c = hang(g, 'n' + i, i * 0.9);
        if (c) this.cloth.push(c);
      }
    }
    if (ctx.assets.has('wind_chime')) {
      const g = slim(ctx, ctx.assets.model('wind_chime'), 'paperWashi', { joints: ['tail'], keep: /^glass/ });
      g.name = 'chime';
      g.userData.dynamic = true;
      // правее раскрытия в небе
      g.position.set(2.62, 2.2, -4.2);
      g.rotation.y = 0.4;
      area.add(g);
      this.chime = g;
      this.tail = hang(g, 'tail', 0);
    }
  }
  private swing(j: Hung, x: number, y: number, z: number) {
    j.o.quaternion.copy(j.q).multiply(this.q.setFromEuler(this.e.set(x, y, z)));
  }
  update(t: number) {
    const w = this.ctx.env.wind,
      gust = Math.max(0, Math.sin(t * 0.37) * 0.6 + Math.sin(t * 0.91 + 1) * 0.4),
      g = w * (0.3 + gust);
    for (const c of this.cloth)
      this.swing(c, w * (0.05 + 0.22 * gust) + Math.sin(t * 1.7 + c.f) * 0.05 * w, Math.sin(t * 1.1 + c.f) * 0.05 * w, 0);
    if (this.tail) this.swing(this.tail, Math.sin(t * 2.6) * 0.4 * g, t * 0.4 + Math.sin(t * 1.3) * 1.2, Math.sin(t * 2.1 + 1) * 0.5 * g);
    if (this.chime) this.chime.rotation.z = Math.sin(t * 2.1) * 0.035 * g;
  }
}

// Десять мисок порошка дугой перед тазом, деревянная подставка и таблички со знаками.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ColorId, Ctx } from '../core/types';
import { ANCHORS, Y } from '../core/layout';
import { COLORS, COLOR_IDS } from '../game/schema';
import { BRUSH, lathe, merge, mesh, noise3, sign, v3 } from './kit';
const D = new THREE.Matrix4(),
  RX = 0.62,
  RZ = 0.58,
  SPAN = 1.46;
/** Точка дуги: a — угол от игрока, k — множитель радиуса. */
function arc(a: number, k = 1): [number, number, number] {
  const [px, , pz] = ANCHORS.pan;
  return [px + Math.sin(a) * RX * k, ANCHORS.powders[1] + 0.05 * (1 - Math.cos(a)), pz + Math.cos(a) * RZ * k];
}
export class Powders {
  private heaps: THREE.InstancedMesh;
  private rest: THREE.Matrix4[] = [];
  at = new Map<ColorId, THREE.Vector3>();
  constructor(ctx: Ctx, root: THREE.Object3D) {
    const bowlGeo = lathe(
        [
          [0, 0.004],
          [0.034, 0.004],
          [0.037, 0],
          [0.041, 0.003],
          [0.04, 0.01],
          [0.062, 0.026],
          [0.078, 0.05],
          [0.08, 0.056],
          [0.077, 0.057],
          [0.06, 0.032],
          [0.04, 0.018],
          [0, 0.014],
        ],
        36,
      ),
      heapGeo = this.heap(),
      tags: THREE.BufferGeometry[] = [],
      sticks: THREE.BufferGeometry[] = [];
    let geo = heapGeo as THREE.BufferGeometry;
    const board = this.board();
    root.add(mesh(board, ctx.mats.get('cedar')));
    COLOR_IDS.forEach((c, i) => {
      const a = -SPAN + (2 * SPAN * i) / (COLOR_IDS.length - 1),
        [x, y, z] = arc(a);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = a * 0.6 + i;
      let node: THREE.Object3D;
      if (ctx.assets.has('powder_bowl')) {
        const m = ctx.assets.model('powder_bowl');
        m.scale.setScalar(0.9);
        g.add(m);
        node = m.getObjectByName('heap') ?? new THREE.Group();
      } else {
        g.add(mesh(bowlGeo, ctx.mats.get(i % 3 ? 'ceramicBrown' : 'ceramicBlue')));
        g.add((node = new THREE.Mesh(heapGeo)));
      }
      // горки всех цветов — одна InstancedMesh
      g.updateMatrixWorld(true);
      if ((node as THREE.Mesh).isMesh) geo = (node as THREE.Mesh).geometry;
      this.rest.push(node.matrixWorld.clone());
      node.removeFromParent();
      this.at.set(c, v3([x, y + 0.06, z]));
      root.add(g);
      // табличка воткнута в горку, лицом к игроку
      const q = new THREE.PlaneGeometry(0.047, 0.047),
        uv = q.attributes.uv,
        yaw = Math.atan2(-2.55 - x, 0.75 - z) * 0.8;
      for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 5) + uv.getX(k)) / 5, (uv.getY(k) + (i < 5 ? 1 : 0)) / 2);
      const place = (g: THREE.BufferGeometry) =>
        g
          .rotateX(-0.62)
          .rotateY(yaw)
          .translate(x - Math.sin(yaw) * 0.03, y + 0.092, z - Math.cos(yaw) * 0.034);
      place(q);
      sticks.push(place(new THREE.BoxGeometry(0.0055, 0.075, 0.002).translate(0, -0.03, -0.0022)));
      tags.push(q);
    });
    const hm = (ctx.mats.powder('silver') as THREE.MeshStandardMaterial).clone();
    hm.color.set(0xffffff);
    this.heaps = new THREE.InstancedMesh(geo, hm, COLOR_IDS.length);
    this.heaps.receiveShadow = true;
    COLOR_IDS.forEach((c, i) => {
      this.heaps.setMatrixAt(i, this.rest[i]);
      this.heaps.setColorAt(i, (ctx.mats.powder(c) as THREE.MeshStandardMaterial).color);
    });
    root.add(this.heaps);
    const tex = sign(640, 256, c => {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      COLOR_IDS.forEach((id, i) => {
        const x = (i % 5) * 128,
          y = i < 5 ? 0 : 128;
        c.fillStyle = '#d9c39a';
        c.fillRect(x, y, 128, 128);
        c.strokeStyle = 'rgba(90,60,30,.22)';
        for (let k = 0; k < 9; k++) {
          c.beginPath();
          c.moveTo(x, y + k * 15 + 4);
          c.bezierCurveTo(x + 40, y + k * 15 + 9, x + 80, y + k * 15 - 3, x + 128, y + k * 15 + 5);
          c.stroke();
        }
        c.fillStyle = COLORS[id].hex;
        c.globalAlpha = 0.85;
        c.fillRect(x + 12, y + 108, 104, 10);
        c.globalAlpha = 1;
        c.fillStyle = '#1d1712';
        c.font = `88px ${BRUSH}`;
        c.fillText(COLORS[id].kanji, x + 64, y + 56);
      });
    });
    const tm = (ctx.mats.get('paperWashi') as THREE.MeshStandardMaterial).clone();
    tm.map = tex;
    tm.color.set(0xffffff);
    tm.side = THREE.DoubleSide;
    const t = mesh(mergeGeometries(tags)!, tm, false);
    t.userData.dynamic = true;
    root.add(t, mesh(merge(sticks), ctx.mats.get('bamboo'), false));
  }
  /** Горка оседает, пока совок черпает. */
  dip(c: ColorId, d: number) {
    const i = COLOR_IDS.indexOf(c);
    this.heaps.setMatrixAt(i, D.makeTranslation(0, -d, 0).multiply(this.rest[i]));
    this.heaps.instanceMatrix.needsUpdate = true;
  }
  private heap() {
    const g = new THREE.CircleGeometry(0.069, 30).rotateX(-Math.PI / 2),
      ring = new THREE.RingGeometry(0.0001, 0.069, 30, 8).rotateX(-Math.PI / 2);
    g.dispose();
    const p = ring.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        r = Math.hypot(x, z) / 0.069;
      p.setY(
        i,
        0.043 +
          0.04 * Math.pow(1 - r, 1.15) * (1 - 0.3 * Math.exp(-r * 9)) +
          (noise3(x * 130 + 40, 1, z * 130 + 40) - 0.5) * 0.007 * (1 - r),
      );
    }
    ring.computeVertexNormals();
    return ring;
  }
  /** Доска дугой на четырёх ножках. */
  private board() {
    const s = new THREE.Shape(),
      [px, , pz] = ANCHORS.pan,
      n = 28,
      e = SPAN + 0.17;
    for (let i = 0; i <= n; i++) {
      const [x, , z] = arc(-e + (2 * e * i) / n, 1.3);
      i ? s.lineTo(x - px, z - pz) : s.moveTo(x - px, z - pz);
    }
    for (let i = n; i >= 0; i--) {
      const [x, , z] = arc(-e + (2 * e * i) / n, 0.84);
      s.lineTo(x - px, z - pz);
    }
    const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.026,
        bevelEnabled: true,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        bevelSegments: 1,
      }).rotateX(Math.PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i) / RX, p.getZ(i) / RZ);
      p.setY(i, p.getY(i) + ANCHORS.powders[1] - 0.003 + 0.05 * (1 - Math.cos(a)));
      p.setX(i, p.getX(i) + px);
      p.setZ(i, p.getZ(i) + pz);
    }
    g.computeVertexNormals();
    const legs = [-1.45, -0.55, 0.55, 1.45].map(a => {
      const [x, y, z] = arc(a, 1.12),
        h = y - 0.03 - Y.doma;
      return new THREE.CylinderGeometry(0.02, 0.024, h, 10).translate(x, Y.doma + h / 2, z);
    });
    return merge([g, ...legs]);
  }
}

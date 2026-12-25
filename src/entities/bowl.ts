// Укладка: бумажная половинка, гнёзда среза, лотки, полёты звёзд, заряд, колотушка, соединение половин.
import * as THREE from 'three';
import type { Ctx, Entities, Star } from '../core/types';
import { ANCHORS } from '../core/layout';
import { SLOTS, TRAYS, slotPos } from '../game/schema';
import { Clock, TAU, easeInOut, easeOut, follow, head, after, lerp, mesh, own, part, patch, rng, sign, smooth, v3 } from './kit';
import { Puffs } from './puffs';
import { RIN, ROUT, halfGeo, strawRing } from './shellgeo';
import { slim, solid, tinted } from './slim';
import { StarBatch, cutStar } from './starmesh';
const R = RIN - 0.003,
  SR = 0.0152,
  PER = 30,
  FLY = 0.24,
  C = v3(ANCHORS.bowl);
/** Гнёзда в плоскости среза: 0 — дальний край (−Z), дальше по часовой, если смотреть сверху. */
export const SLOT_XZ = Array.from({ length: SLOTS }, (_, i) => {
  const s = slotPos(i);
  return { x: Math.sin(s.a) * s.r * R, z: -Math.cos(s.a) * s.r * R, a: s.a, ring: s.ring };
});
export class Bowl {
  root = new THREE.Group();
  /** Всё, что вздрагивает и уезжает вместе с чашей. */
  body = new THREE.Group();
  private lid: THREE.Object3D;
  private batch: StarBatch;
  private trayBatch: StarBatch;
  private trayG: THREE.InstancedMesh;
  private edge: THREE.Mesh;
  private trayY = new Float32Array(TRAYS);
  private trayFill: (Star | null)[] = Array(TRAYS).fill(null);
  private regrow = new Float32Array(TRAYS * PER).fill(1);
  private sel = -1;
  private slots: (Star | null)[] = Array(SLOTS).fill(null);
  private fly = new Float32Array(SLOTS).fill(1);
  private leave = new Float32Array(SLOTS);
  private from = Array.from({ length: SLOTS }, () => new THREE.Vector3());
  private to = Array.from({ length: SLOTS }, () => new THREE.Vector3());
  private jig: Float32Array;
  private settle = 0;
  private settleTo = 0;
  private rings: THREE.InstancedMesh;
  private hinted: number[] = [];
  private hintK = 0;
  private grains: THREE.InstancedMesh;
  private paper!: THREE.MeshStandardMaterial;
  private gu = { uK: { value: 0 } };
  private slotGrains: number[][] = [];
  private grainFree = 0;
  private quake = { t: 9, a: 0 };
  private mallet: THREE.Object3D;
  private scoop: THREE.Object3D;
  private puffs: Puffs;
  private moved = true;
  private trayDirty = true;
  private last = { slot: -1, tray: 0 };
  constructor(
    private ctx: Ctx,
    private clock: Clock,
    private onBall: () => void,
  ) {
    const area = ctx.group('workshop'),
      { assets, mats } = ctx;
    this.root.userData.dynamic = true;
    this.root.position.copy(C);
    this.root.name = 'bowl';
    area.add(this.root);
    this.root.add(this.body);
    const half = () => {
      const g = new THREE.Group();
      g.add(mesh(halfGeo(), mats.get('paperShell')));
      return g;
    };
    this.body.add(half());
    this.lid = half();
    this.lid.rotation.x = Math.PI;
    this.lid.visible = false;
    this.body.add(this.lid);
    const ring = slim(ctx, strawRing(ctx, 0.118, 0.026), 'straw');
    ring.position.set(C.x, 0.36, C.z);
    area.add(ring);
    this.body.add(this.sheet());
    this.grains = this.makeGrains();
    this.body.add(this.grains);
    const g = cutStar(ctx.quality.level ? 14 : 10);
    this.batch = new StarBatch(ctx, g, SLOTS, 0.5);
    this.body.add(this.batch.mesh);
    const rr = rng(17);
    this.jig = Float32Array.from({ length: SLOTS * 4 }, () => rr() - 0.5);
    this.rings = this.makeRings();
    this.body.add(this.rings);
    // лотки
    this.trayBatch = new StarBatch(ctx, g, TRAYS * PER, 0.34);
    this.trayBatch.mesh.userData.dynamic = true;
    area.add(this.trayBatch.mesh);
    const tg = solid(ctx, assets.has('star_tray') ? assets.model('star_tray') : this.tray(), 'cypress');
    this.trayG = new THREE.InstancedMesh(tg, tinted(ctx, 'cypress'), TRAYS);
    this.trayG.receiveShadow = true;
    this.trayG.frustumCulled = false;
    this.edge = mesh(new THREE.TorusGeometry(0.5, 0.0085, 4, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4), this.glowMat(), false, false);
    this.edge.scale.set(0.355, 0.4, 0.262);
    this.edge.visible = false;
    this.edge.userData.dynamic = true;
    area.add(this.trayG, this.edge);
    this.mallet = slim(ctx, assets.has('mallet') ? assets.model('mallet') : this.makeMallet(), 'cypress');
    this.mallet.visible = false;
    this.mallet.userData.dynamic = true;
    area.add(this.mallet);
    this.scoop = slim(ctx, assets.has('scoop_charge') ? assets.model('scoop_charge') : this.makeScoop(), 'cedar');
    this.scoop.visible = false;
    this.scoop.userData.dynamic = true;
    area.add(this.scoop);
    this.puffs = new Puffs(ctx, 90);
    area.add(this.puffs.points);
  }
  private glow: THREE.MeshBasicMaterial | null = null;
  private glowMat() {
    return (this.glow ??= new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.5, 1.05, 0.55),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }));
  }
  private tray() {
    const g = new THREE.Group(),
      W = 0.24,
      D = 0.17,
      H = 0.042,
      m = this.ctx.mats.get('cypress'),
      b = (w: number, h: number, d: number, x: number, y: number, z: number) =>
        g.add(mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m));
    b(W, 0.008, D, 0, 0.004, 0);
    for (const s of [-1, 1]) {
      b(W, H, 0.009, 0, H / 2, (s * (D - 0.009)) / 2);
      b(0.009, H, D - 0.018, (s * (W - 0.009)) / 2, H / 2, 0);
    }
    return g;
  }
  private makeMallet() {
    const g = new THREE.Group();
    g.add(
      mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.085, 20).rotateZ(Math.PI / 2).translate(0, 0.026, 0), this.ctx.mats.get('cypress')),
      mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.24, 10).rotateX(Math.PI / 2).translate(0, 0.026, 0.12), this.ctx.mats.get('cedar')),
    );
    return g;
  }
  private makeScoop() {
    const g = new THREE.Group(),
      m = (this.ctx.mats.get('bamboo') as THREE.MeshStandardMaterial).clone();
    m.side = THREE.DoubleSide;
    g.add(
      mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.05, 20, 1, true, 0.6, 5.1).rotateX(-1.2), m),
      mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8).rotateX(1.2).translate(0, 0.03, 0.12), m),
    );
    return g;
  }
  /** Лист рисовой бумаги под срезом: на нём карандашом намечены гнёзда. */
  private sheet() {
    const S = 1024,
      tex = sign(S, S, c => {
        const r = rng(4);
        c.fillStyle = '#d8c8a6';
        c.fillRect(0, 0, S, S);
        c.globalAlpha = 0.18;
        for (let i = 0; i < 900; i++) {
          c.strokeStyle = i % 3 ? '#fff8e6' : '#8a6f45';
          c.lineWidth = 0.7 + r() * 1.4;
          const x = r() * S,
            y = r() * S,
            a = r() * TAU,
            l = 10 + r() * 46;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.6) * l * 1.6, y + Math.sin(a + 0.6) * l * 1.6);
          c.stroke();
        }
        c.globalAlpha = 1;
        const k = S / 2 / 0.16;
        for (const s of SLOT_XZ) {
          const x = S / 2 + s.x * k,
            y = S / 2 + s.z * k,
            g = c.createRadialGradient(x, y, 0, x, y, 0.0145 * k);
          g.addColorStop(0, 'rgba(70,46,22,.6)');
          g.addColorStop(0.72, 'rgba(70,46,22,.34)');
          g.addColorStop(1, 'rgba(70,46,22,0)');
          c.fillStyle = g;
          c.fillRect(x - 60, y - 60, 120, 120);
          c.strokeStyle = 'rgba(58,36,16,.55)';
          c.lineWidth = 2.2;
          c.beginPath();
          c.arc(x, y, 0.0135 * k, 0, TAU);
          c.stroke();
        }
      });
    const m = (this.paper = own(this.ctx, 'paperWashi', { roughness: 0.95 }));
    m.map = tex;
    m.color.set(0xffffff);
    const g = new THREE.RingGeometry(0.0001, 0.1575, 56, 14).rotateX(-Math.PI / 2),
      p = g.attributes.position,
      uv = g.attributes.uv,
      rr = rng(8);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        q = Math.hypot(x, z) / 0.1575;
      uv.setXY(i, 0.5 + x / 0.32, 0.5 - z / 0.32);
      p.setY(i, -0.0118 + 0.004 * q ** 6 + (q < 0.99 ? (rr() - 0.5) * 0.0012 : 0));
    }
    g.computeVertexNormals();
    return mesh(g, m, false);
  }
  private makeRings() {
    const g = new THREE.TorusGeometry(0.0148, 0.0011, 5, 26).rotateX(Math.PI / 2),
      m = new THREE.InstancedMesh(g, this.glowMat(), SLOTS);
    m.frustumCulled = false;
    m.count = 0;
    m.renderOrder = 3;
    return m;
  }
  /** Заряд: зёрна на рисовой шелухе. Порог появления у каждого свой, падение считает шейдер. */
  private makeGrains() {
    const low = this.ctx.quality.level === 0,
      N = low ? 500 : 950,
      size = low ? 0.0056 : 0.0049,
      r = rng(23),
      g = new THREE.IcosahedronGeometry(1, 0).scale(0.8, 0.62, 1.25),
      th = new Float32Array(N),
      m = own(this.ctx, 'charge', { roughness: 0.75 });
    patch(m, 'grain', s => {
      Object.assign(s.uniforms, this.gu);
      head(s, 'vertexShader', 'attribute float aTh; uniform float uK;');
      after(s, 'vertexShader', 'begin_vertex', 'float gq = clamp((uK * 1.12 - aTh) / .1, 0., 1.); transformed *= step(.001, gq);');
      after(
        s,
        'vertexShader',
        'project_vertex',
        'mvPosition.xyz += (viewMatrix * vec4(0., (1. - gq) * (1. - gq) * .13, 0., 0.)).xyz; gl_Position = projectionMatrix * mvPosition;',
      );
    });
    m.color.set(0xffffff);
    m.map = null;
    const im = new THREE.InstancedMesh(g, m, N),
      M = new THREE.Matrix4(),
      E = new THREE.Euler(),
      Q = new THREE.Quaternion(),
      P = new THREE.Vector3(),
      S = new THREE.Vector3(),
      c = new THREE.Color(),
      inSlots = Math.floor(N * 0.36);
    this.slotGrains = SLOT_XZ.map(() => []);
    for (let i = 0; i < N; i++) {
      let x = 0,
        z = 0;
      if (i < inSlots) {
        const s = i % SLOTS,
          a = r() * TAU,
          d = Math.sqrt(r()) * 0.0135;
        x = SLOT_XZ[s].x + Math.cos(a) * d;
        z = SLOT_XZ[s].z + Math.sin(a) * d;
        this.slotGrains[s].push(i);
      } else
        for (let q = 0; q < 40; q++) {
          const a = r() * TAU,
            d = Math.sqrt(r()) * 0.153;
          x = Math.cos(a) * d;
          z = Math.sin(a) * d;
          if (SLOT_XZ.every(s => (s.x - x) ** 2 + (s.z - z) ** 2 > 0.0137 ** 2)) break;
        }
      const s = size * (0.7 + r() * 0.65);
      M.compose(P.set(x, -0.0078 + r() * 0.0046, z), Q.setFromEuler(E.set(r() * 3, r() * 6, r() * 3)), S.setScalar(s));
      im.setMatrixAt(i, M);
      th[i] = r();
      const husk = r();
      im.setColorAt(i, husk > 0.78 ? c.set('#a88a55') : husk > 0.6 ? c.set('#5b4a34') : c.setScalar(0.028 + r() * 0.03));
    }
    g.setAttribute('aTh', new THREE.InstancedBufferAttribute(th, 1));
    im.receiveShadow = true;
    im.frustumCulled = false;
    im.visible = false;
    im.userData.th = Float32Array.from(th);
    this.grainFree = N;
    return im;
  }
  reset() {
    this.slots.fill(null);
    this.fly.fill(1);
    this.leave.fill(0);
    this.settle = this.settleTo = 0;
    this.gu.uK.value = 0;
    this.grains.visible = false;
    this.lid.visible = false;
    this.body.position.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.body.scale.setScalar(1);
    this.body.visible = true;
    this.hint([]);
    this.moved = true;
  }
  trays(stars: Star[]) {
    for (let i = 0; i < TRAYS; i++) {
      this.trayFill[i] = stars[i] ?? null;
      for (let k = 0; k < PER; k++) if (stars[i]) this.trayBatch.layers(i * PER + k, stars[i].layers);
    }
    if (this.sel >= stars.length) this.select(-1);
    this.trayDirty = true;
  }
  select(i: number) {
    this.sel = i;
    this.edge.visible = i >= 0;
    this.trayDirty = true;
  }
  /** Звезда k в лотке t, мировые координаты. */
  private inTray(t: number, k: number, o: THREE.Vector3) {
    const p = ANCHORS.trays[t],
      up = k >= 24,
      c = up ? ((k - 24) % 3) * 1.6 - 1.6 : (k % 6) - 2.5,
      q = up ? Math.floor((k - 24) / 3) - 0.5 : Math.floor(k / 6) - 1.5,
      j = (k * 0.618 + t * 0.37) % 1;
    return o.set(
      p[0] + c * 0.0355 + (j - 0.5) * 0.004,
      p[1] + this.trayY[t] + (up ? 0.043 : 0.022),
      p[2] + q * 0.0365 + (((j * 7) % 1) - 0.5) * 0.004,
    );
  }
  private home(slot: number, o: THREE.Vector3) {
    const s = SLOT_XZ[slot],
      k = 1 - this.settle,
      j = slot * 4;
    return o.set(s.x + this.jig[j] * 0.0034 * k, -0.0006 + (0.0016 + this.jig[j + 1] * 0.0032) * k, s.z + this.jig[j + 2] * 0.0034 * k);
  }
  set(slot: number, star: Star | null, instant = false) {
    if (slot < 0 || slot >= SLOTS) return;
    const was = this.slots[slot];
    this.slots[slot] = star;
    this.moved = true;
    if (!star) {
      if (was && !instant) this.leave[slot] = 1;
      else this.leave[slot] = 0;
      this.fly[slot] = 1;
      return;
    }
    this.leave[slot] = 0;
    this.batch.layers(slot, star.layers);
    if (instant) {
      this.fly[slot] = 1;
      return;
    }
    let t = this.trayFill.findIndex(q => q?.id === star.id);
    if (t < 0) t = Math.max(0, this.sel);
    const k = (slot * 7 + 3) % PER;
    this.inTray(t, k, this.from[slot]).sub(C);
    this.regrow[t * PER + k] = -0.25;
    this.trayDirty = true;
    this.fly[slot] = 0;
    this.last = { slot, tray: t };
  }
  hint(slots: number[]) {
    this.hinted = slots;
    this.rings.count = slots.length;
    slots.forEach((s, i) => {
      M4.makeTranslation(SLOT_XZ[s].x, this.slots[s] ? 0.0072 : -0.0035, SLOT_XZ[s].z);
      this.rings.setMatrixAt(i, M4);
    });
    this.rings.instanceMatrix.needsUpdate = true;
    this.hintK = 1;
  }
  pick(ray: THREE.Raycaster): { slot?: number; tray?: number } | null {
    const { origin: o, direction: d } = ray.ray,
      at = (y: number) => {
        const k = (y - o.y) / d.y;
        return k > 0 ? { x: o.x + d.x * k, z: o.z + d.z * k } : null;
      };
    const p = at(C.y);
    if (p && this.body.visible) {
      const x = p.x - C.x,
        z = p.z - C.z;
      let best = -1,
        bd = 1e9;
      for (let i = 0; i < SLOTS; i++) {
        const q = (SLOT_XZ[i].x - x) ** 2 + (SLOT_XZ[i].z - z) ** 2;
        if (q < bd) {
          bd = q;
          best = i;
        }
      }
      // у внешнего края палец часто ложится на стенку: запас больше
      if (bd < (SLOT_XZ[best].ring ? 0.03 : 0.036) ** 2) return { slot: best };
    }
    const q = at(ANCHORS.trays[0][1] + 0.035);
    if (q)
      for (let i = 0; i < TRAYS; i++) {
        const t = ANCHORS.trays[i];
        if (this.trayFill[i] && Math.abs(q.x - t[0]) < 0.145 && Math.abs(q.z - t[2]) < 0.112) return { tray: i };
      }
    return null;
  }
  charge(k: number) {
    const u = this.gu.uK,
      a = u.value;
    k = Math.min(1, Math.max(0, k));
    this.grains.visible = k > 0 || a > 0;
    // под стоящими звёздами зёрен нет
    const th = this.grains.geometry.getAttribute('aTh') as THREE.InstancedBufferAttribute,
      src = this.grains.userData.th as Float32Array;
    this.slotGrains.forEach((l, s) => l.forEach(i => th.setX(i, this.slots[s] ? 9 : src[i])));
    th.needsUpdate = true;
    if (k <= a) {
      u.value = k;
      return this.clock.run(0.1);
    }
    const s = this.scoop,
      sec = 0.45 + (k - a) * 1.5;
    s.visible = true;
    let next = 0;
    const husk = new THREE.Color('#7c6846');
    return this.clock
      .run(sec, q => {
        const e = smooth(0, 0.16, q) * (1 - smooth(0.86, 1, q)),
          w = this.clock.t * 5.2;
        u.value = lerp(a, k, smooth(0.14, 0.95, q));
        s.position.set(
          C.x + Math.cos(w) * 0.075 * e + (1 - e) * 0.26,
          C.y + 0.1 + (1 - e) * 0.16,
          C.z + Math.sin(w) * 0.06 * e + (1 - e) * 0.18 + 0.02,
        );
        s.rotation.set(0.5 * e, 0.5, Math.sin(w * 6) * 0.13 * e);
        if (e > 0.8 && q > next) {
          next = q + 0.035 / sec;
          this.puffs.emit(
            s.position.x,
            C.y + 0.06,
            s.position.z,
            Math.sin(w * 3) * 0.12,
            -0.15,
            Math.cos(w * 5) * 0.12,
            husk,
            0.012,
            0.45,
            3,
          );
        }
      })
      .then(() => void (s.visible = false));
  }
  /** angle — где стукнули по краю (0 — дальний, по часовой). */
  tap(angle: number) {
    this.quake.t = 0;
    this.quake.a = angle;
    this.settleTo = 1 - (1 - this.settleTo) * 0.74;
    const m = this.mallet,
      x = Math.sin(angle),
      z = -Math.cos(angle);
    m.visible = true;
    void this.clock
      .run(0.42, k => {
        // удар — в первый миг, затем отскок и уход
        const back = easeOut(part(k, 0.02, 0.75)),
          d = ROUT + 0.052 + back * 0.09;
        m.position.set(C.x + x * d, C.y - 0.035 + back * 0.05, C.z + z * d);
        m.rotation.set(0, Math.atan2(-z, x) + 0, 0.25 + back * 0.5, 'YXZ');
        m.scale.setScalar(1 - smooth(0.8, 1, k) * 0.98);
      })
      .then(() => {
        if (this.quake.t > 0.38) m.visible = false;
      });
    for (let i = 0; i < 7; i++)
      this.puffs.emit(
        C.x + x * 0.14,
        C.y + 0.01,
        C.z + z * 0.14,
        (this.jig[i] || 0) * 0.3 - x * 0.06,
        0.18,
        (this.jig[i + 9] || 0) * 0.3 - z * 0.06,
        DUST,
        0.014,
        0.5,
        3,
      );
  }
  close() {
    this.hint([]);
    this.select(-1);
    this.finishFlights();
    const B = v3(ANCHORS.ball).sub(C),
      L = this.lid,
      b = this.body;
    L.visible = true;
    return this.clock
      .run(2.5, k => {
        const down = easeInOut(part(k, 0, 0.36)),
          hit = part(k, 0.36, 0.44),
          go = easeInOut(part(k, 0.52, 0.97));
        L.position.set((1 - down) * -0.05, 0.0046 + (1 - down) * 0.34, (1 - down) * -0.12);
        L.rotation.set(Math.PI - (1 - down) * 0.75, 0, (1 - down) * 0.18);
        b.position.set(B.x * go, B.y * go + Math.sin(go * Math.PI) * 0.17 - Math.sin(hit * Math.PI) * 0.007, B.z * go);
        b.rotation.set(go * 0.5, 0, -go * Math.PI * 0.5);
        b.scale.setScalar(1 - go * 0.055);
      })
      .then(() => {
        b.visible = false;
        this.onBall();
      });
  }
  private finishFlights() {
    this.fly.fill(1);
    this.leave.fill(0);
    this.moved = true;
  }
  update(dt: number) {
    // под зёрнами бумага темнеет: просветов между ними не видно
    this.paper.color.setRGB(1, 1, 1).lerp(DARK, this.gu.uK.value);
    if (Math.abs(this.settle - this.settleTo) > 1e-3) {
      this.settle = follow(this.settle, this.settleTo, 14, dt);
      this.moved = true;
    }
    for (let i = 0; i < SLOTS; i++) {
      if (this.fly[i] < 1) {
        this.fly[i] = Math.min(1, this.fly[i] + dt / FLY);
        this.moved = true;
      }
      if (this.leave[i] > 0) {
        this.leave[i] = Math.max(0, this.leave[i] - dt / 0.16);
        this.moved = true;
      }
    }
    if (this.moved) {
      this.moved = false;
      this.writeSlots();
    }
    this.updateTrays(dt);
    const q = this.quake;
    if (q.t < 0.6 && !this.lid.visible) {
      q.t += dt;
      const e = Math.exp(-q.t * 11) * Math.sin(q.t * 70),
        x = Math.sin(q.a),
        z = -Math.cos(q.a);
      this.body.position.set(-x * e * 0.006, 0, -z * e * 0.006);
      this.body.rotation.set(z * e * 0.03, 0, -x * e * 0.03);
    }
    if (this.hinted.length || this.sel >= 0) {
      const w = 0.62 + 0.3 * Math.sin(this.clock.t * 5);
      this.glowMat().opacity = w;
    }
    this.puffs.update(dt, 0.36, 1.2);
  }
  private writeSlots() {
    const o = this.to[0];
    for (let i = 0; i < SLOTS; i++) {
      const on = this.slots[i],
        lv = this.leave[i],
        j = i * 4;
      if (!on && !lv) {
        this.batch.hide(i);
        continue;
      }
      this.home(i, o);
      const k = this.fly[i],
        ks = 1 - this.settle * 0.7,
        ev = on ? 1 + this.jig[j + 3] * 0.3 * (1 - on.even) : 1;
      if (k < 1) {
        const e = k * (2 - k),
          f = this.from[i];
        this.batch.put(
          i,
          lerp(f.x, o.x, e),
          lerp(f.y, o.y, e) + Math.sin(k * Math.PI) * 0.075,
          lerp(f.z, o.z, e),
          SR * ev,
          k * 6 - 6,
          0,
          0,
        );
      } else
        this.batch.put(
          i,
          o.x,
          o.y + (1 - (lv || 1)) * 0.05,
          o.z,
          SR * ev * (lv || 1),
          this.jig[j] * 0.24 * ks,
          this.jig[j + 1] * 6,
          this.jig[j + 2] * 0.24 * ks,
        );
    }
  }
  private updateTrays(dt: number) {
    for (let t = 0; t < TRAYS; t++) {
      const y = t === this.sel ? 0.014 : 0;
      if (Math.abs(this.trayY[t] - y) > 2e-4) {
        this.trayY[t] = follow(this.trayY[t], y, 14, dt);
        this.trayDirty = true;
      }
    }
    let live = this.trayDirty;
    for (let i = 0; i < this.regrow.length; i++)
      if (this.regrow[i] < 1) {
        this.regrow[i] = Math.min(1, this.regrow[i] + dt * 3);
        live = true;
      }
    if (!live) return;
    this.trayDirty = false;
    ANCHORS.trays.forEach((p, t) => {
      this.trayG.setMatrixAt(t, M4.makeTranslation(p[0], p[1] + this.trayY[t], p[2]));
      if (t === this.sel) this.edge.position.set(p[0], p[1] + this.trayY[t] + 0.049, p[2]);
    });
    this.trayG.instanceMatrix.needsUpdate = true;
    const o = this.to[1];
    for (let t = 0; t < TRAYS; t++)
      for (let k = 0; k < PER; k++) {
        const i = t * PER + k;
        if (!this.trayFill[t]) {
          this.trayBatch.hide(i);
          continue;
        }
        this.inTray(t, k, o);
        const s = Math.max(0, easeOut(Math.max(0, this.regrow[i]))),
          j = (k * 0.37 + t * 0.21) % 1;
        this.trayBatch.put(i, o.x, o.y, o.z, SR * s, (j - 0.5) * 0.7, j * 40, (((j * 5) % 1) - 0.5) * 0.7);
        this.trayBatch.glow(i, t === this.sel ? 0.35 : 0);
      }
  }
  api(): Entities['bowl'] {
    return this;
  }
}
const M4 = new THREE.Matrix4(),
  DARK = new THREE.Color(0.13, 0.1, 0.075),
  DUST = new THREE.Color('#8d7a5a');

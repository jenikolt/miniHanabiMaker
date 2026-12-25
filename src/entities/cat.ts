// Кот мастерской: днём спит или умывается на циновке, к вечеру сидит в проёме на ящике и смотрит в небо.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { ANCHORS } from '../core/layout';
import { Clock, clamp, follow, merge, mesh, smooth, v3 } from './kit';
import { slim } from './slim';
import { aimAt, type Watch } from './sky-watch';
interface Body {
  root: THREE.Group;
  /** Масштаб дыхания и вздрагивания. */
  body: THREE.Object3D;
  n: Record<'head' | 'earL' | 'earR' | 'tail' | 'tail2', { o: THREE.Object3D; q: THREE.Quaternion } | null>;
  eyes: THREE.Object3D[];
}
const SEAT = 0.42,
  /** Кот мастера крупный. */
  BIG = 1.16;
export class Cat {
  private sit: Body;
  private loaf: Body;
  private box: THREE.Object3D;
  private where: 'day' | 'window' = 'day';
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private ear = 0;
  private earGo = 0;
  private jump = 0;
  private purr = 0;
  private scared = false;
  private thunder = -1;
  private blink = 2;
  private wash = 0;
  private mood = 14;
  private at_ = new THREE.Vector3();
  constructor(
    private ctx: Ctx,
    private clock: Clock,
    private watch: Watch,
  ) {
    const area = ctx.group('workshop');
    this.sit = this.load('cat_sit');
    this.loaf = this.load('cat_loaf');
    this.sit.root.scale.setScalar(BIG);
    this.loaf.root.scale.setScalar(BIG);
    area.add(this.sit.root, this.loaf.root);
    this.box = this.crate();
    this.box.userData.dynamic = true;
    area.add(this.box);
    watch.on(b => {
      // звук дошёл: первый гром пугает, к остальным кот привыкает
      this.thunder = b.pos.distanceTo(this.at_) / 340;
    });
    this.go('day');
  }
  private load(name: string): Body {
    const g = new THREE.Group();
    g.userData.dynamic = true;
    if (this.ctx.assets.has(name)) g.add(this.ctx.assets.model(name));
    else g.add(this.stub(name === 'cat_loaf'));
    slim(this.ctx, g, 'catWhite', { joints: ['head', 'earL', 'earR', 'tail', 'tail2'], keep: /^catEye/, cast: true });
    const find = (k: string) => {
        const o = g.getObjectByName(k);
        return o ? { o, q: o.quaternion.clone() } : null;
      },
      eyes: THREE.Object3D[] = [];
    g.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).name.startsWith('catEye')) eyes.push(m);
    });
    return {
      root: g,
      body: g,
      n: { head: find('head'), earL: find('earL'), earR: find('earR'), tail: find('tail'), tail2: find('tail2') },
      eyes,
    };
  }
  /** Запасной кот из шаров, пока нет модели. */
  private stub(low: boolean) {
    const g = new THREE.Group(),
      m = this.ctx.mats,
      s = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) =>
        new THREE.SphereGeometry(r, 18, 12).scale(sx, sy, sz).translate(x, y, z);
    g.add(mesh(merge([low ? s(0.12, 0, 0.09, 0, 0.9, 0.75, 1.4) : s(0.1, 0, 0.12, 0, 0.95, 1.35, 1)]), m.get('catWhite')));
    const h = new THREE.Group();
    h.name = 'head';
    h.position.set(0, low ? 0.15 : 0.26, low ? 0.13 : 0.03);
    h.add(mesh(s(0.055, 0, 0.02, 0.01), m.get('catWhite')));
    for (const e of [-1, 1]) {
      const q = new THREE.Group();
      q.name = e < 0 ? 'earR' : 'earL';
      q.position.set(e * 0.03, 0.06, 0);
      q.add(mesh(new THREE.ConeGeometry(0.018, 0.035, 4), m.get(e < 0 ? 'catBlack' : 'catGinger')));
      h.add(q);
    }
    g.add(h);
    const t = new THREE.Group();
    t.name = 'tail';
    t.position.set(0, 0.03, -0.09);
    t.add(mesh(new THREE.TorusGeometry(0.09, 0.013, 8, 16, 2.4).rotateX(Math.PI / 2), m.get('catBlack')));
    g.add(t);
    return g;
  }
  /** Ящик с подушкой: с него кот виден в кадре окна. */
  private crate() {
    const g = new THREE.Group(),
      w = 0.44,
      d = 0.34,
      h = SEAT - 0.03,
      b = (x: number, y: number, z: number, a: number, e: number, c: number) => new THREE.BoxGeometry(a, e, c).translate(x, y, z),
      l: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        l.push(b(0, 0.036 + i * 0.078, (s * d) / 2, w, 0.073, 0.012));
        l.push(b((s * w) / 2, 0.036 + i * 0.078, 0, 0.012, 0.073, d - 0.014));
      }
    for (const s of [-1, 1]) for (const t of [-1, 1]) l.push(b(s * (w / 2 - 0.02), h / 2, t * (d / 2 + 0.009), 0.032, h, 0.009));
    l.push(b(0, h - 0.006, 0, w + 0.01, 0.012, d + 0.01));
    g.add(mesh(merge(l), this.ctx.mats.get('cedar')));
    const p = new THREE.BoxGeometry(0.42, 0.075, 0.33, 16, 4, 14),
      a = p.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i) / 0.21,
        z = a.getZ(i) / 0.165,
        k = Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 5)) * Math.sqrt(Math.max(0, 1 - Math.abs(z) ** 5));
      a.setY(i, a.getY(i) * (0.25 + 0.75 * k) - 0.02 * Math.exp(-(x * x + z * z) * 3));
    }
    p.computeVertexNormals();
    const c = mesh(p, this.ctx.mats.get('zabuton'));
    c.position.y = h + 0.016;
    g.add(c);
    const q = ANCHORS.catWindow;
    g.position.set(q[0], q[1], q[2]);
    g.rotation.y = 0.12;
    g.traverse(o => (o.castShadow = false));
    return g;
  }
  go = (w: 'day' | 'window') => {
    this.where = w;
    const win = w === 'window';
    this.box.visible = win;
    this.sit.root.visible = win;
    this.loaf.root.visible = !win;
    this.wash = 0;
    this.mood = 14;
    this.scared = false;
    if (win) {
      const p = ANCHORS.catWindow;
      this.sit.root.position.set(p[0], p[1] + SEAT - 0.002, p[2]);
      // спина к комнате, морда к реке
      this.sit.root.rotation.y = Math.PI + 0.1;
      this.at_.copy(this.sit.root.position);
    } else {
      const p = ANCHORS.catDay;
      this.loaf.root.position.copy(v3(p));
      this.loaf.root.rotation.y = 0.65;
      this.sit.root.position.copy(v3(p));
      this.sit.root.rotation.y = 0.5;
      this.at_.copy(v3(p));
    }
    this.yaw = this.pitch = this.roll = this.jump = 0;
    this.ctx.shadowsDirty();
  };
  at() {
    return this.at_.clone();
  }
  pet() {
    this.purr = 3.2;
    this.earGo = 0;
    return this.clock.run(1.9, k => {
      this.petK = Math.sin(Math.min(1, k * 1.15) * Math.PI);
      this.petW = Math.sin(k * 13);
    });
  }
  private petK = 0;
  private petW = 0;
  private aim = { yaw: 0, pitch: 0 };
  private e = new THREE.Euler(0, 0, 0, 'YXZ');
  private q = new THREE.Quaternion();
  private turn(n: { o: THREE.Object3D; q: THREE.Quaternion } | null, x: number, y: number, z: number) {
    if (n) n.o.quaternion.copy(n.q).multiply(this.q.setFromEuler(this.e.set(x, y, z)));
  }
  update(dt: number) {
    const t = this.clock.t,
      win = this.where === 'window';
    // днём меняет позу, пока на него не смотрят в упор
    if (!win) {
      this.mood -= dt;
      if (this.mood < 0) {
        const up = this.loaf.root.visible;
        if (this.ctx.rig.pose !== 'room' && this.ctx.rig.pose !== 'title') {
          this.sit.root.visible = up;
          this.loaf.root.visible = !up;
          this.wash = up ? 1 : 0;
          this.mood = up ? 22 : 40;
          this.ctx.shadowsDirty();
        } else this.mood = 3;
      }
    }
    const B = this.sit.root.visible ? this.sit : this.loaf,
      asleep = !win && B === this.loaf && this.petK < 0.05;
    let y = 0,
      p = 0,
      r = 0,
      sp = 3;
    if (win) {
      const w = this.watch;
      if (w.since < 4.2 && w.last.at > 0) {
        aimAt(this.at_, this.sit.root.rotation.y, 0.27, w.last.pos, this.aim);
        y = clamp(this.aim.yaw, -1, 1);
        p = clamp(this.aim.pitch, -0.1, 0.55);
        sp = 5;
      } else if (w.now - w.lift < 4) {
        // следит за подъёмом
        p = 0.05 + 0.45 * smooth(0, 3, w.now - w.lift);
      } else {
        const c = Math.floor(t / 5.5),
          a = Math.sin(c * 12.9) * 0.5;
        // изредка оглядывается в комнату
        y = c % 5 === 3 ? 2.0 * Math.sign(a) : a;
        p = 0.05 + Math.sin(c * 7.7) * 0.1;
        r = c % 5 === 3 ? 0.1 : 0;
        sp = 2.2;
      }
    } else if (B === this.sit && this.wash) {
      // умывается: голова вниз и мелкие кивки
      const c = (t % 9) / 9,
        k = smooth(0.05, 0.12, c) * (1 - smooth(0.72, 0.8, c));
      p = -0.62 * k + Math.sin(t * 7.5) * 0.09 * k;
      y = 0.35 * k + Math.sin(t * 3.7) * 0.05 * k;
      r = 0.2 * k;
      sp = 9;
    } else {
      p = -0.16 + Math.sin(t * 0.9) * 0.01;
      r = 0.06;
    }
    // гром
    if (this.thunder >= 0) {
      this.thunder -= dt;
      if (this.thunder < 0 && win) {
        this.earGo = this.scared ? 0.45 : 1;
        this.jump = this.scared ? 0.25 : 1;
        this.scared = true;
      }
    }
    this.earGo = Math.max(0, this.earGo - dt * (this.earGo > 0.5 ? 0.35 : 0.6));
    this.ear = follow(this.ear, this.earGo, 16, dt);
    this.jump = Math.max(0, this.jump - dt * 2.6);
    this.petK = Math.max(0, this.petK - dt * 0.2);
    const k = this.petK;
    p = p * (1 - k) + 0.3 * k;
    r += k * (0.28 + 0.12 * this.petW);
    this.yaw = follow(this.yaw, y, sp, dt);
    this.pitch = follow(this.pitch, p, sp, dt);
    this.roll = follow(this.roll, r, sp, dt);
    this.purr = Math.max(0, this.purr - dt);
    const hum = this.purr > 0 ? Math.sin(t * 150) * 0.0016 : 0;
    this.turn(B.n.head, -this.pitch, this.yaw, this.roll);
    // уши поводят сами и прижимаются при громе
    const fl = (s: number) => {
      const q = Math.sin(t * 1.7 + s * 2) * Math.sin(t * 0.53 + s);
      return q > 0.72 ? Math.sin(t * 38) * 0.22 : 0;
    };
    const e = this.ear;
    this.turn(B.n.earL, -0.75 * e, 0.5 * e + fl(1) + (this.yaw - y) * 0.2, -0.6 * e);
    this.turn(B.n.earR, -0.75 * e, -0.5 * e + fl(4) + (this.yaw - y) * 0.2, 0.6 * e);
    const lz = asleep ? 0.04 : 0.16 + this.jump * 0.3,
      w = t * (asleep ? 0.7 : 1.25);
    this.turn(B.n.tail, 0, Math.sin(w) * lz, 0);
    this.turn(B.n.tail2, 0, Math.sin(w - 1.1) * lz * 2.4, 0);
    const br = Math.sin(t * (asleep ? 1.7 : 2.6)) * 0.011,
      j = Math.sin(this.jump * Math.PI) * 0.09 * this.jump;
    B.body.scale.set(BIG, BIG, BIG).multiply(V.set(1 + br * 0.8 + j * 0.5 + hum, 1 + br * 0.4 - j + k * 0.03, 1 + br + hum));
    // моргает; спит с закрытыми глазами
    this.blink -= dt;
    if (this.blink < 0) this.blink = 2.4 + ((t * 7.3) % 3.4);
    const open = !asleep && this.blink > 0.13 && !(k > 0.35);
    for (const q of B.eyes) q.visible = open;
  }
}
const V = new THREE.Vector3();

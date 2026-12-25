// Оклейка: полосы бумаги ложатся по движению пальца, темнеют от клея и сохнут; карта покрытия на 500 точек.
import * as THREE from 'three';
import type { Ctx, Shell } from '../core/types';
import { ANCHORS } from '../core/layout';
import { Clock, GLSL_NOISE, after, clamp, easeInOut, easeOut, head, lerp, mesh, own, part, patch, rng, sign, v3 } from './kit';
import { slim } from './slim';
import { RBALL, dress, halfGeo, strawRing, wrapMaterial, type Dress } from './shellgeo';
const N = 500,
  MAX = 170,
  LEN = 0.225,
  WID = 0.088,
  /** С этой доли мелкие щели считаются закрытыми. */
  SEAL = 0.92,
  C = v3(ANCHORS.ball);
export const SHELF_SCALE = 0.71;
export class Ball {
  root = new THREE.Group();
  /** Вращаемая часть: шар и полосы. */
  private spin = new THREE.Group();
  private core: THREE.Object3D;
  private wrap: THREE.Mesh;
  private strips: THREE.InstancedMesh;
  private born: THREE.InstancedBufferAttribute;
  private flat: THREE.InstancedBufferAttribute;
  private u = { uT: { value: 0 } };
  private n = 0;
  private total = 0;
  private dirs: Float32Array;
  private hits = new Uint8Array(N);
  private covered = 0;
  private quats = Array.from({ length: MAX }, () => new THREE.Quaternion());
  private seeds: Float32Array;
  private vel = new THREE.Vector2();
  private lastHit = new THREE.Vector3();
  private lastAt = -9;
  private laidAt = new THREE.Vector3();
  private pending = false;
  private dress: Dress | null = null;
  private shell: Shell | null = null;
  private place = v3(ANCHORS.ball);
  constructor(
    private ctx: Ctx,
    private clock: Clock,
    private shelfAt: (i: number) => THREE.Vector3,
    private onShelf: (i: number, s: Shell | null) => void,
  ) {
    const area = ctx.group('workshop');
    this.root.name = 'ball';
    this.root.userData.dynamic = true;
    this.root.position.copy(C);
    this.root.visible = false;
    area.add(this.root);
    this.root.add(this.spin);
    const ring = slim(ctx, strawRing(ctx, 0.108, 0.024), 'straw');
    ring.position.set(C.x, 0.36, C.z);
    area.add(ring);
    // голый шар: две половины со швом
    const c = new THREE.Group(),
      k = RBALL / 0.1665,
      g = halfGeo(56);
    for (const s of [0, 1]) {
      const h = mesh(g, ctx.mats.get('paperShell'));
      h.rotation.x = s * Math.PI;
      c.add(h);
    }
    c.scale.setScalar(k);
    c.rotation.set(0.5, 0, -Math.PI / 2);
    const seam = mesh(new THREE.TorusGeometry(0.1662, 0.0012, 5, 90).rotateX(Math.PI / 2), ctx.mats.get('paperKraft'), false);
    c.add(seam);
    slim(ctx, c, 'paperShell', { cast: true });
    this.core = c;
    this.spin.add(c);
    this.wrap = mesh(new THREE.SphereGeometry(RBALL * 1.006, 56, 36), wrapMaterial(ctx));
    this.wrap.visible = false;
    this.spin.add(this.wrap);
    this.dirs = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N,
        r = Math.sqrt(1 - y * y),
        a = i * 2.399963;
      this.dirs.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    }
    const R = rng(12);
    this.seeds = Float32Array.from({ length: MAX }, () => R());
    const sg = this.stripGeo();
    sg.setAttribute('aBorn', (this.born = new THREE.InstancedBufferAttribute(new Float32Array(MAX).fill(-99), 1)));
    sg.setAttribute('aFlat', (this.flat = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2)));
    this.strips = new THREE.InstancedMesh(sg, this.stripMat(), MAX);
    this.strips.count = 0;
    this.strips.receiveShadow = true;
    this.strips.frustumCulled = false;
    this.spin.add(this.strips);
  }
  /** Полоса, изогнутая по шару: середина в +Z, длина вдоль X. */
  private stripGeo() {
    const g = new THREE.PlaneGeometry(1, 1, 22, 7),
      p = g.attributes.position,
      v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) * LEN) / RBALL,
        b = (p.getY(i) * WID) / RBALL;
      v.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(RBALL);
      p.setXYZ(i, v.x, v.y, v.z);
      g.attributes.normal.setXYZ(i, v.x / RBALL, v.y / RBALL, v.z / RBALL);
    }
    return g;
  }
  private stripMat() {
    const tex = sign(512, 208, c => {
      const r = rng(6);
      c.fillStyle = '#ecdcb8';
      c.fillRect(0, 0, 512, 208);
      for (let i = 0; i < 900; i++) {
        c.globalAlpha = 0.05 + r() * 0.1;
        c.strokeStyle = i % 2 ? '#9a7647' : '#fffaf0';
        c.lineWidth = 0.6 + r() * 1.3;
        const x = r() * 512,
          y = r() * 208,
          l = 14 + r() * 50;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + l * 0.5, y + (r() - 0.5) * 16, x + l, y + (r() - 0.5) * 14);
        c.stroke();
      }
      c.globalAlpha = 1;
    });
    const m = own(this.ctx, 'paperKraft', { side: THREE.DoubleSide, roughness: 0.8 });
    m.map = tex;
    m.normalMap = null;
    m.color.set(0xffffff);
    m.alphaTest = 0.5;
    return patch(m, 'strip', s => {
      Object.assign(s.uniforms, this.u);
      head(s, 'vertexShader', 'attribute float aBorn; attribute vec2 aFlat; uniform float uT; varying vec2 vSu; varying vec3 vSt;');
      // полоса раскатывается за пальцем: ещё не прижатый конец приподнят
      after(
        s,
        'vertexShader',
        'begin_vertex',
        `{ float age = uT - aBorn, p = clamp(age / .28, 0., 1.) * 1.35, lift = max(0., uv.x - p + .35 * (1. - step(1.35, p)));
          vSu = uv; vSt = vec3(clamp(age / 7., 0., 1.), aFlat.x, aFlat.y); lift = p >= 1.35 ? 0. : lift;
          transformed += normalize(position) * lift * lift * .055;
          float bump = sin(uv.x * 31. + aFlat.y * 40.) * sin(uv.y * 9. + aFlat.y * 17. + uv.x * 6.);
          transformed += normalize(position) * (.0011 + bump * .0009) * (1. - aFlat.x); }`,
      );
      head(s, 'fragmentShader', `varying vec2 vSu; varying vec3 vSt; float eWet; ${GLSL_NOISE}`);
      after(
        s,
        'fragmentShader',
        'color_fragment',
        `{ vec3 q = vec3(vSu * vec2(34., 13.), vSt.z * 50.); float n = eNoise(q), n2 = eNoise(q * 3.1);
          float ex = min(vSu.x, 1. - vSu.x) * 2.5, ey = min(vSu.y, 1. - vSu.y), e = min(ex, ey) - (n * .05 + n2 * .035);
          diffuseColor.a = smoothstep(-.012, .012, e) ;
          float dry = smoothstep(.1, 1., vSt.x + (n - .5) * .35 + .15 * smoothstep(.12, 0., e));
          eWet = 1. - dry; diffuseColor.rgb *= (.92 + .16 * fract(vSt.z * 7.3)) * mix(vec3(1.), vec3(.84, .79, .7), eWet);
          diffuseColor.rgb += vec3(.1, .09, .07) * smoothstep(.06, .02, e) * dry;
          diffuseColor.rgb *= .4 + .6 * smoothstep(-.004, .026, e);
          float fold = abs(sin(vSu.x * 23. + n * 5. + vSt.z * 30.)) ;
          diffuseColor.rgb *= 1. - .3 * smoothstep(.16, 0., fold) * (1. - vSt.y); }`,
      );
      after(s, 'fragmentShader', 'roughnessmap_fragment', 'roughnessFactor = mix(.85, .3, eWet);');
    });
  }
  show(on: boolean) {
    this.root.visible = on;
    if (on) {
      this.root.position.copy(C);
      this.root.scale.setScalar(1);
    }
  }
  /** Повернуть шар самым большим просветом к камере: полоса, положенная по центру, закроет его вдоль. */
  next() {
    if (this.dress || this.sealed || !this.root.visible) return;
    const d = this.dirs,
      free: number[] = [];
    for (let k = 0; k < N; k++) if (!this.hits[k]) free.push(k);
    if (!free.length) return;
    const a = (LEN / RBALL) * 0.5,
      b = (WID / RBALL) * 0.5,
      skip = Math.max(1, Math.floor(free.length / 70)),
      best = { n: -1, z: new THREE.Vector3(), x: new THREE.Vector3() },
      z = V5,
      x0 = V6,
      y0 = V7,
      x = V8;
    for (let q = 0; q < free.length; q += skip) {
      z.fromArray(d, free[q] * 3);
      x0.set(Math.abs(z.y) < 0.9 ? 0 : 1, Math.abs(z.y) < 0.9 ? 1 : 0, 0)
        .cross(z)
        .normalize();
      y0.crossVectors(z, x0);
      for (let o = 0; o < 8; o++) {
        const c = Math.cos((o * Math.PI) / 8),
          s = Math.sin((o * Math.PI) / 8);
        x.copy(x0).multiplyScalar(c).addScaledVector(y0, s);
        let n = 0;
        for (const k of free) {
          const j = k * 3,
            dz = d[j] * z.x + d[j + 1] * z.y + d[j + 2] * z.z;
          if (dz < 0.5) continue;
          const dx = d[j] * x.x + d[j + 1] * x.y + d[j + 2] * x.z,
            dy2 = 1 - dz * dz - dx * dx;
          if (dy2 < b * b && Math.abs(Math.atan2(dx, dz)) < a) n++;
        }
        if (n > best.n) {
          best.n = n;
          best.z.copy(z);
          best.x.copy(x);
        }
      }
    }
    // местные оси просвета → взгляд камеры и её «вправо»
    const cam = this.ctx.camera,
      to = V5.setFromMatrixPosition(cam.matrixWorld).sub(this.root.position).normalize(),
      right = V6.setFromMatrixColumn(cam.matrixWorld, 0);
    right.addScaledVector(to, -right.dot(to)).normalize();
    const world = new THREE.Quaternion().setFromRotationMatrix(M1.makeBasis(right, V7.crossVectors(to, right), to)),
      goal = (sign: number) => {
        const lx = best.x.clone().multiplyScalar(sign),
          l = new THREE.Quaternion().setFromRotationMatrix(M1.makeBasis(lx, new THREE.Vector3().crossVectors(best.z, lx), best.z));
        return world.clone().multiply(l.invert());
      },
      g1 = goal(1),
      g2 = goal(-1),
      from = this.spin.quaternion.clone(),
      end = from.angleTo(g1) <= from.angleTo(g2) ? g1 : g2;
    this.vel.set(0, 0);
    this.lastAt = -9;
    this.goal = end;
    void this.clock.run(0.45, k => {
      if (this.goal === end) this.spin.quaternion.copy(from).slerp(end, easeInOut(k));
      if (k >= 1 && this.goal === end) this.goal = null;
    });
  }
  private goal: THREE.Quaternion | null = null;
  private get sealed() {
    return this.covered / N >= SEAL;
  }
  reset() {
    this.goal = null;
    this.n = this.total = this.covered = 0;
    this.hits.fill(0);
    this.strips.count = 0;
    this.strips.visible = true;
    this.core.visible = true;
    this.wrap.visible = false;
    this.spin.quaternion.identity();
    this.vel.set(0, 0);
    this.dress?.root.removeFromParent();
    this.dress?.dispose();
    this.dress = null;
    this.shell = null;
    this.lastAt = -9;
    this.root.position.copy(C);
    this.root.rotation.set(0, 0, 0);
    this.root.scale.setScalar(1);
  }
  turn(dx: number, dy: number) {
    // медленное самовращение от игры не сбивает доворот к просвету
    if (Math.abs(dx) + Math.abs(dy) < 0.004) {
      if (!this.goal) this.rotate(dx, dy);
      return;
    }
    this.goal = null;
    this.rotate(dx, dy);
    this.vel.set(dx, dy);
  }
  private rotate(dx: number, dy: number) {
    const right = V1.setFromMatrixColumn(this.ctx.camera.matrixWorld, 0);
    this.spin.quaternion.premultiply(Q1.setFromAxisAngle(right, dy)).premultiply(Q1.setFromAxisAngle(UP, dx)).normalize();
  }
  /** Точка луча на шаре в его системе (единичная), или null. */
  private hit(ray: THREE.Raycaster, o: THREE.Vector3) {
    const c = this.root.position,
      d = ray.ray.direction,
      oc = V2.copy(ray.ray.origin).sub(c),
      b = oc.dot(d),
      R = RBALL * 1.02,
      q = b * b - (oc.lengthSq() - R * R);
    if (q < 0 || !this.root.visible) return null;
    o.copy(d)
      .multiplyScalar(-b - Math.sqrt(q))
      .add(oc)
      .applyQuaternion(Q1.copy(this.spin.quaternion).invert())
      .normalize();
    return o;
  }
  strip(ray: THREE.Raycaster) {
    // полосу кладут, не дожидаясь конца поворота: доворачиваем сразу
    if (this.goal) {
      this.spin.quaternion.copy(this.goal);
      this.goal = null;
    }
    const p = this.hit(ray, V3);
    if (!p || this.dress) return 0;
    const now = this.clock.t,
      fresh = now - this.lastAt > 0.22 || p.distanceTo(this.lastHit) > 0.9;
    this.lastAt = now;
    if (fresh) {
      // первое касание: полоса поперёк взгляда, движение пальца её довернёт
      this.lastHit.copy(p);
      const right = V4.setFromMatrixColumn(this.ctx.camera.matrixWorld, 0).applyQuaternion(Q1.copy(this.spin.quaternion).invert());
      this.pending = true;
      return this.lay(p, right);
    }
    const dir = V4.copy(p).sub(this.lastHit),
      far = p.distanceTo(this.laidAt) * RBALL;
    if (this.pending && far > 0.012) {
      this.pending = false;
      this.lastHit.copy(p);
      this.n = (this.n + MAX - 1) % MAX;
      this.total--;
      return this.lay(this.laidAt.clone(), dir.clone(), this.born.getX(this.n));
    }
    if (far < LEN * 0.68) return 0;
    this.lastHit.lerp(p, 0.5);
    this.pending = false;
    return this.lay(p, V4.copy(p).sub(this.laidAt));
  }
  private lay(at: THREE.Vector3, dir: THREE.Vector3, born = this.clock.t) {
    const i = this.n;
    this.n = (i + 1) % MAX;
    this.total++;
    const z = V5.copy(at).normalize(),
      x = V6.copy(dir).addScaledVector(z, -dir.dot(z));
    if (x.lengthSq() < 1e-8) x.set(1, 0, 0).addScaledVector(z, -z.x);
    x.normalize();
    const y = V7.crossVectors(z, x);
    this.laidAt.copy(at);
    const q = this.quats[i].setFromRotationMatrix(M1.makeBasis(x, y, z)),
      layer = 1.004 + (this.total % 400) * 0.00005;
    this.strips.setMatrixAt(i, M1.compose(ZERO, q, V8.setScalar(layer)));
    this.strips.instanceMatrix.needsUpdate = true;
    this.strips.count = Math.min(MAX, Math.max(this.strips.count, i + 1));
    this.born.setX(i, born);
    this.born.needsUpdate = true;
    this.flat.setXY(i, 0.12, this.seeds[i]);
    this.flat.needsUpdate = true;
    // покрытие: точки сферы под полосой (с небольшим напуском)
    const a = (LEN / RBALL) * 0.5,
      b = (WID / RBALL) * 0.5,
      d = this.dirs;
    let add = 0;
    for (let k = 0; k < N; k++) {
      const j = k * 3,
        dz = d[j] * z.x + d[j + 1] * z.y + d[j + 2] * z.z;
      if (dz < 0.5) continue;
      const dx = d[j] * x.x + d[j + 1] * x.y + d[j + 2] * x.z,
        dy = d[j] * y.x + d[j + 1] * y.y + d[j + 2] * y.z;
      if (Math.abs(Math.atan2(dx, dz)) < a && Math.abs(dy) < b) {
        if (!this.hits[k]) {
          add++;
          this.covered++;
        }
        if (this.hits[k] < 250) this.hits[k]++;
      }
    }
    if (this.sealed && !this.wrap.visible) {
      // оставшиеся щели затянуты нижним слоем той же бумаги
      this.wrap.visible = true;
      this.core.visible = false;
    }
    return add / N;
  }
  press(ray: THREE.Raycaster) {
    const p = this.hit(ray, V3);
    if (!p || !this.strips.count) return 0;
    let gain = 0;
    for (let i = 0; i < this.strips.count; i++) {
      const c = V5.set(0, 0, 1).applyQuaternion(this.quats[i]),
        d = c.distanceTo(p);
      if (d > 0.62) continue;
      const f = this.flat.getX(i);
      if (f >= 1) continue;
      const n = Math.min(1, f + 0.1 * (1 - d / 0.62) + 0.015);
      this.flat.setX(i, n);
      gain += n - f;
    }
    if (gain) this.flat.needsUpdate = true;
    return gain / Math.max(20, this.strips.count);
  }
  state() {
    if (!this.covered) return { cover: 0, even: 0 };
    let s = 0,
      s2 = 0,
      fl = 0;
    for (let i = 0; i < N; i++)
      if (this.hits[i]) {
        const h = Math.min(this.hits[i], 6);
        s += h;
        s2 += h * h;
      }
    const m = s / this.covered,
      dev = Math.sqrt(Math.max(0, s2 / this.covered - m * m)) / m;
    for (let i = 0; i < this.strips.count; i++) fl += this.flat.getX(i);
    fl /= Math.max(1, this.strips.count);
    return { cover: this.sealed ? 1 : this.covered / N, even: clamp(0.55 * (1 - Math.max(0, dev - 0.22) * 1.25) + 0.45 * fl, 0, 1) };
  }
  finish(shell: Shell) {
    this.dress?.root.removeFromParent();
    this.dress?.dispose();
    const D = (this.dress = dress(this.ctx, shell)),
      q0 = this.spin.quaternion.clone(),
      q1 = new THREE.Quaternion(),
      idx = D.band.geometry.attributes.position.count;
    this.shell = shell;
    this.root.add(D.root);
    this.root.visible = true;
    if (!this.strips.count) {
      this.wrap.visible = true;
      this.core.visible = false;
    }
    D.band.geometry.setDrawRange(0, 0);
    return this.clock.run(2.3, k => {
      this.spin.quaternion.copy(q0).slerp(q1, easeInOut(part(k, 0, 0.3)));
      const b = part(k, 0.22, 0.6);
      D.band.geometry.setDrawRange(0, Math.floor((b * idx) / 6) * 6);
      const c = easeOut(part(k, 0.5, 0.72)),
        t = easeOut(part(k, 0.62, 0.85)),
        g = part(k, 0.72, 1);
      D.cord.visible = c > 0;
      D.cord.scale.set(1 + (1 - c) * 0.35, c, 1 + (1 - c) * 0.35);
      D.tail.visible = t > 0;
      D.tail.position.y = (1 - t) * 0.12;
      D.tag.visible = g > 0;
      D.tag.scale.setScalar(Math.max(0.01, easeOut(g)));
      D.tag.rotation.z = Math.sin(g * 14) * (1 - g) * 0.6;
    });
  }
  toShelf(i: number) {
    const from = this.root.position.clone(),
      to = this.shelfAt(i).add(V1.set(0, RBALL * SHELF_SCALE, 0)),
      s = this.shell;
    return this.clock
      .run(1.5, k => {
        const e = easeInOut(k);
        this.root.position.lerpVectors(from, to, e);
        this.root.position.y += Math.sin(e * Math.PI) * 0.22;
        this.root.scale.setScalar(lerp(1, SHELF_SCALE, e));
        this.root.rotation.y = -e * Math.PI * 0.5;
      })
      .then(() => {
        this.root.visible = false;
        this.onShelf(i, s);
      });
  }
  update(dt: number) {
    if (!this.root.visible) return;
    this.u.uT.value = this.clock.t;
    if (this.vel.lengthSq() > 1e-7) {
      // лёгкий доворот после отпускания
      this.vel.multiplyScalar(Math.exp(-dt * 9));
      this.rotate(this.vel.x * 0.35, this.vel.y * 0.35);
    }
  }
}
const UP = new THREE.Vector3(0, 1, 0),
  ZERO = new THREE.Vector3(),
  Q1 = new THREE.Quaternion(),
  M1 = new THREE.Matrix4(),
  [V1, V2, V3, V4, V5, V6, V7, V8] = Array.from({ length: 8 }, () => new THREE.Vector3());

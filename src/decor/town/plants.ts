// Растения холма: трава, мискант, цветы (экземпляры с изгибом на ветру) и сосна-рамка с ветвями-ярусами.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { matrix, seeded, tint, type Kit, type V3 } from './kit';
import { bend } from './mats';

type Geo = THREE.BufferGeometry;
/** Травинка: сужающаяся лента, согнутая наружу. */
function blade(a: number, r0: number, h: number, w: number, lean: number, seg: number, root: number, tip: number): Geo {
  const v: number[] = [],
    c: number[] = [],
    A = new THREE.Color(root),
    B = new THREE.Color(tip),
    dx = Math.cos(a),
    dz = Math.sin(a),
    at = (t: number): V3 => {
      const d = r0 + lean * t * t;
      return [dx * d, h * (t - 0.28 * (lean / h) * t * t), dz * d];
    };
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg,
      t1 = (i + 1) / seg,
      p = at(t0),
      q = at(t1),
      w0 = (w * (1 - t0 ** 1.5)) / 2,
      w1 = (w * (1 - t1 ** 1.5)) / 2,
      L = (o: V3, k: number): V3 => [o[0] - dz * k, o[1], o[2] + dx * k],
      put = (o: V3, t: number) => {
        v.push(...o);
        const m = A.clone().lerp(B, t);
        c.push(m.r, m.g, m.b);
      };
    put(L(p, -w0), t0);
    put(L(p, w0), t0);
    put(L(q, w1), t1);
    if (i < seg - 1) {
      put(L(p, -w0), t0);
      put(L(q, w1), t1);
      put(L(q, -w1), t1);
    }
  }
  const g = new THREE.BufferGeometry(),
    n = new Float32Array(v.length);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  // нормали вверх-наружу: трава принимает свет как поверхность, без мельтешения
  for (let i = 0; i < n.length; i += 3) n.set([dx * 0.35, 0.93, dz * 0.35], i);
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
export function tuft(seed: number, n: number, h: number, w: number, spread: number, root: number, tip: number, seg = 2) {
  const r = seeded(seed);
  return mergeGeometries(
    Array.from({ length: n }, (_, i) =>
      blade((i / n) * 6.28 + r(), r() * spread * 0.4, h * (0.6 + r() * 0.5), w, spread * (0.4 + r() * 0.8), seg, root, tip),
    ),
  )!;
}
const strip = (g: Geo) => {
  const q = g.index ? g.toNonIndexed() : g;
  q.deleteAttribute('uv');
  return q;
};
/** Мискант: дуги листьев и метёлки на высоких стеблях. */
function susuki(seed: number) {
  const r = seeded(seed),
    l: Geo[] = [tuft(seed, 20, 1.15, 0.016, 0.75, 0x35401e, 0x8a8a4c, 4)];
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28,
      lean = 0.25 + r() * 0.35,
      h = 1.5 + r() * 0.5,
      x = Math.cos(a) * lean,
      z = Math.sin(a) * lean;
    l.push(blade(a, 0.03, h, 0.01, lean, 3, 0x6d6a3a, 0xb09a62));
    // метёлка: пучок тонких прядей, клонится в одну сторону
    for (let j = 0; j < 9; j++) {
      const b = blade(a + (r() - 0.5) * 1.5, 0, 0.3 + r() * 0.12, 0.017, 0.1 + r() * 0.13, 3, 0xb99f74, 0xf0e2c4);
      b.translate(x * 0.9, h * (0.86 + j * 0.008) - 0.28 * lean * 0.9, z * 0.9);
      l.push(b);
    }
  }
  return mergeGeometries(l)!;
}
/** Паучья лилия: красный зонтик изогнутых лепестков. */
function lily() {
  const l: Geo[] = [strip(tint(new THREE.CylinderGeometry(0.004, 0.006, 0.42, 4, 1, true).translate(0, 0.21, 0), 0x5d7a3a))];
  for (let i = 0; i < 9; i++) {
    const b = blade((i / 9) * 6.28, 0.01, 0.07, 0.02, 0.075, 3, 0xc41f17, 0xe8402a);
    b.translate(0, 0.41, 0);
    l.push(b);
    const s = blade((i / 9) * 6.28 + 0.3, 0.01, 0.13, 0.004, 0.12, 2, 0xd8382a, 0xf28a5a);
    s.translate(0, 0.41, 0);
    l.push(s);
  }
  return mergeGeometries(l)!;
}
/** Колокольчик или ромашка: короткий кустик с несколькими звёздочками. */
function daisy(seed: number, petal: number, core: number) {
  const r = seeded(seed),
    l: Geo[] = [tuft(seed, 5, 0.2, 0.014, 0.1, 0x33461f, 0x6d8a45)];
  for (let i = 0; i < 4; i++) {
    const x = (r() - 0.5) * 0.2,
      z = (r() - 0.5) * 0.2,
      y = 0.2 + r() * 0.16;
    l.push(strip(tint(new THREE.CylinderGeometry(0.003, 0.003, y, 3, 1, true).translate(x, y / 2, z), 0x55703a)));
    l.push(strip(tint(new THREE.CircleGeometry(0.032, 6).rotateX(-1.1 + r() * 0.6).translate(x, y, z), petal)));
    l.push(strip(tint(new THREE.CircleGeometry(0.01, 5).rotateX(-0.9).translate(x, y + 0.006, z + 0.004), core)));
  }
  return mergeGeometries(l)!;
}
export function herbs(k: Kit) {
  const mat = (h: number, amp: number) =>
    k.mats.once(`herb${h}`, () => {
      const m = k.mats.plain(0.85);
      m.vertexColors = true;
      m.side = THREE.DoubleSide;
      return bend(m, h, amp);
    });
  return {
    grass: (l: THREE.Matrix4[]) => k.many(tuft(3, 6, 0.34, 0.013, 0.17, 0x1f2e14, 0x7f9450), mat(0.4, 0.05), l),
    lawn: (l: THREE.Matrix4[]) => k.many(tuft(5, 9, 0.17, 0.012, 0.15, 0x24331a, 0x7d8f4c, 1), mat(0.4, 0.05), l),
    tall: (l: THREE.Matrix4[]) => k.many(tuft(9, 8, 0.62, 0.012, 0.34, 0x26331a, 0x9a9c58, 2), mat(0.4, 0.05), l),
    susuki: (l: THREE.Matrix4[]) => k.many(susuki(21), mat(1.8, 0.16), l),
    lily: (l: THREE.Matrix4[]) => k.many(lily(), mat(0.4, 0.05), l),
    /** Колокольчики и ромашки вперемешку — одним вызовом. */
    wild: (l: THREE.Matrix4[]) =>
      k.many(mergeGeometries([daisy(4, 0x6a62c4, 0xe8e0ff), daisy(8, 0xf4efe2, 0xe2b13a).translate(0.16, 0, 0.1)])!, mat(0.4, 0.05), l),
  };
}
/** Пучок хвои: иглы полусферой. */
function needles(n: number, len: number) {
  const v: number[] = [],
    c: number[] = [],
    r = seeded(13),
    A = new THREE.Color(0x141f12),
    B = new THREE.Color(0x4a6638);
  for (let i = 0; i < n; i++) {
    const a = i * 2.399,
      y = 0.12 + 0.88 * ((i + 0.5) / n),
      q = Math.sqrt(1 - y * y),
      l = len * (0.8 + r() * 0.35),
      d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q],
      w = 0.0075;
    v.push(-d[2] * w, 0, d[0] * w, d[2] * w, 0, -d[0] * w, d[0] * l, d[1] * l, d[2] * l);
    c.push(A.r, A.g, A.b, A.r, A.g, A.b, B.r, B.g, B.b);
  }
  const g = new THREE.BufferGeometry(),
    nn = new Float32Array(v.length);
  for (let i = 0; i < nn.length; i += 3) nn[i + 1] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
export interface Bough {
  /** Точка на стволе 0..1, конец ветви относительно корня дерева, толщина. */
  t: number;
  to: V3;
  r: number;
  pads: number;
}
/** Старая сосна: изогнутый ствол, ветви с плоскими ярусами хвои. */
export function pine(k: Kit, base: V3, trunk: V3[], r0: number, boughs: Bough[], seed: number, tuftsPerPad = 34) {
  const r = seeded(seed),
    P = (q: V3): V3 => [base[0] + q[0], base[1] + q[1], base[2] + q[2]],
    curve = new THREE.CatmullRomCurve3(trunk.map(q => new THREE.Vector3(...P(q)))),
    list: THREE.Matrix4[] = [],
    taper = (c: THREE.Curve<THREE.Vector3>, a: number, b: number, seg: number, sides: number) => {
      const g = new THREE.TubeGeometry(c, seg, 1, sides),
        p = g.attributes.position,
        uv = g.attributes.uv,
        o = new THREE.Vector3(),
        len = c.getLength();
      for (let i = 0; i <= seg; i++) {
        c.getPointAt(i / seg, o);
        for (let j = 0; j <= sides; j++) {
          const n = i * (sides + 1) + j,
            q = (a + (b - a) * (i / seg)) * (1 + 0.1 * Math.sin(j * 2.2 + i * 1.7));
          p.setXYZ(n, o.x + (p.getX(n) - o.x) * q, o.y + (p.getY(n) - o.y) * q, o.z + (p.getZ(n) - o.z) * q);
          uv.setXY(n, (j / sides) * a * 6.28, (i / seg) * len);
        }
      }
      k.mesh(g, 'bark');
    },
    pad = (c: THREE.Vector3, w: number) => {
      for (let i = 0; i < tuftsPerPad; i++) {
        const a = i * 2.399,
          d = Math.sqrt((i + 0.5) / tuftsPerPad) * w;
        list.push(
          matrix(
            [c.x + Math.cos(a) * d, c.y + (1 - (d / w) ** 2) * 0.16 * w + (r() - 0.5) * 0.08, c.z + Math.sin(a) * d * 0.8],
            [Math.sin(a) * 0.5 * (d / w), r() * 6, -Math.cos(a) * 0.5 * (d / w)],
            0.85 + r() * 0.5,
          ),
        );
      }
    };
  taper(curve, r0, r0 * 0.35, 18, 9);
  for (const b of boughs) {
    const A = curve.getPointAt(b.t),
      B = new THREE.Vector3(...P(b.to)),
      mid = A.clone().lerp(B, 0.5),
      L = A.distanceTo(B);
    mid.y += 0.1 * L * (r() - 0.2);
    mid.z += (r() - 0.5) * 0.25 * L;
    const c = new THREE.CatmullRomCurve3([
      A,
      A.clone()
        .lerp(mid, 0.5)
        .add(new THREE.Vector3(0, 0.05 * L, 0)),
      mid,
      B.clone()
        .lerp(mid, 0.4)
        .add(new THREE.Vector3(0, -0.05 * L, 0)),
      B,
    ]);
    taper(c, b.r, b.r * 0.25, 10, 6);
    for (let i = 0; i < b.pads; i++) {
      const t = 1 - (i / b.pads) * 0.72,
        q = c.getPointAt(t),
        side = (i % 2 ? 1 : -1) * (i ? 0.35 + r() * 0.3 : 0),
        e = q.clone().add(new THREE.Vector3(side * 0.6, 0.12 + r() * 0.12, side));
      if (i)
        taper(
          new THREE.CatmullRomCurve3([
            q,
            q
              .clone()
              .lerp(e, 0.5)
              .add(new THREE.Vector3(0, 0.05, 0)),
            e,
          ]),
          b.r * 0.35,
          0.008,
          4,
          4,
        );
      pad(e, 0.42 + r() * 0.26 + (i === 0 ? 0.08 : 0));
    }
  }
  const m = k.mats.once('needles', () => {
    const q = k.mats.plain(0.7);
    q.vertexColors = true;
    q.side = THREE.DoubleSide;
    return q;
  });
  k.many(needles(16, 0.19), m, list);
}

// Звёзды: шарики порошка слой за слоем. Одна InstancedMesh на место (таз, чаша, лотки, поддоны).
import * as THREE from 'three';
import { COLORS, COLOR_IDS, type ColorId } from '../game/schema';
import type { Ctx } from '../core/types';
import { GLSL_NOISE, after, head, merge, noise3, patch } from './kit';
const lin = (h: string) => new THREE.Color(h);
/** Палитры шейдера: сухой порошок и цвет будущего огня. */
export const POWDER = COLOR_IDS.map(c => lin(COLORS[c].powder)),
  FLAME = COLOR_IDS.map(c => lin(COLORS[c].hex));
const CUT = 0.42;
/** Целая звезда: неровный шарик. */
export function wholeStar(detail: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position,
    n = g.attributes.normal as THREE.BufferAttribute,
    uv = g.attributes.uv,
    v = new THREE.Vector3(),
    q = new THREE.Vector3(),
    h = (d: THREE.Vector3) => 1 + (noise3(d.x * 2.3 + 5, d.y * 2.3 + 5, d.z * 2.3 + 5) - 0.5) * 0.17;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    q.copy(v);
    v.multiplyScalar(h(v));
    p.setXYZ(i, v.x, v.y, v.z);
    // нормаль приблизительно по градиенту неровности: грани не видны
    const e = 0.05,
      gx = h(q.clone().add(new THREE.Vector3(e, 0, 0))) - h(q),
      gy = h(q.clone().add(new THREE.Vector3(0, e, 0))) - h(q),
      gz = h(q.clone().add(new THREE.Vector3(0, 0, e))) - h(q);
    q.x -= gx / e;
    q.y -= gy / e;
    q.z -= gz / e;
    q.normalize();
    n.setXYZ(i, q.x, q.y, q.z);
    uv.setXY(i, 0, 0);
  }
  return g;
}
/** Звезда со срезанной макушкой: на срезе видны кольца слоёв. uv.x = радиус среза, uv.y = 1 на срезе. */
export function cutStar(seg: number) {
  const pts: THREE.Vector2[] = [],
    a1 = Math.asin(CUT);
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + ((a1 + Math.PI / 2) * i) / 5;
    pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a)), Math.sin(a)));
  }
  const body = new THREE.LatheGeometry(pts, seg),
    r = Math.cos(a1),
    cap = new THREE.RingGeometry(0, r, seg, 1).rotateX(-Math.PI / 2).translate(0, CUT, 0);
  const u = body.attributes.uv,
    bp = body.attributes.position;
  for (let i = 0; i < u.count; i++) {
    u.setXY(i, 0, 0);
    const k = i % 6 === 5 ? 1 : 1 + (noise3(bp.getX(i) * 2.5 + 9, bp.getY(i) * 2.5, bp.getZ(i) * 2.5 + 9) - 0.5) * 0.14;
    bp.setXYZ(i, bp.getX(i) * k, bp.getY(i) * k, bp.getZ(i) * k);
  }
  const cu = cap.attributes.uv,
    cp = cap.attributes.position;
  for (let i = 0; i < cu.count; i++) cu.setXY(i, Math.hypot(cp.getX(i), cp.getZ(i)) / r, 1);
  return merge([body, cap]);
}
export interface StarUniforms {
  uWet: { value: number };
  uGrow: { value: number };
  uFire: { value: number };
}
/** Материал звёзд: цвет слоя порошком, мокрый блеск, свежий слой нарастает пятнами, на срезе — кольца с искрой огня. */
export function starMaterial(ctx: Ctx, u: StarUniforms) {
  const m = ctx.mats.powder('silver').clone() as THREE.MeshStandardMaterial;
  m.color.set(0xffffff);
  m.map = null;
  m.name = 'stars:ent';
  return patch(m, 'stars', s => {
    Object.assign(s.uniforms, u, { uPow: { value: POWDER }, uHex: { value: FLAME } });
    head(
      s,
      'vertexShader',
      'attribute vec4 aLay; attribute float aLit;\nvarying vec4 vLay; varying vec3 vObj; varying vec2 vCut; varying float vLit;',
    );
    after(s, 'vertexShader', 'begin_vertex', 'vLay = aLay; vObj = position; vCut = uv; vLit = aLit;');
    head(
      s,
      'fragmentShader',
      `uniform vec3 uPow[10]; uniform vec3 uHex[10]; uniform float uWet, uGrow, uFire;
      varying vec4 vLay; varying vec3 vObj; varying vec2 vCut; varying float vLit; vec3 eFlame; float eWet; ${GLSL_NOISE}`,
    );
    after(
      s,
      'fragmentShader',
      'color_fragment',
      `{
        float n = eNoise(vObj * 5. + vLay.x * 7.), g = eNoise(vObj * 22.);
        int a = int(vLay.x + .5), b = int(vLay.y + .5), c = int(vLay.z + .5); float cnt = floor(vLay.w + .5);
        vec3 core = vec3(.052, .045, .04), under = cnt > 1.5 ? uPow[b] : core,
          col = cnt < .5 ? core : mix(under, uPow[a], smoothstep(n - .12, n + .14, uGrow * 1.7 - .14));
        eFlame = uHex[a] * vLit * .5; eWet = uWet * (.72 + .5 * n);
        if (vCut.y > .5) {
          float r = vCut.x, d = (1. - r) / .72 * cnt, fw = fwidth(d) * 1.2; int i = int(floor(d));
          int id = i == 0 ? a : i == 1 ? b : c; float in01 = fract(d);
          if (d >= cnt) { col = core * .8; eFlame = vec3(0); }
          else {
            col = mix(uPow[id], uHex[id], .3) * (.72 + .28 * smoothstep(0., .18 + fw, in01) );
            eFlame = uHex[id] * uFire * (.55 + .45 * smoothstep(.9, .3, abs(in01 - .5) * 2.)) * (1. + vLit);
          }
          eWet = 0.;
        }
        diffuseColor.rgb = col * (.8 + .4 * g) * mix(1.12, .78, clamp(eWet, 0., 1.));
      }`,
    );
    after(s, 'fragmentShader', 'roughnessmap_fragment', 'roughnessFactor = mix(.93, .24, clamp(eWet, 0., 1.));');
    after(s, 'fragmentShader', 'emissivemap_fragment', 'totalEmissiveRadiance += eFlame;');
  });
}
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  S = new THREE.Vector3(),
  P = new THREE.Vector3(),
  E = new THREE.Euler();
/** Набор звёзд с общим материалом. */
export class StarBatch {
  mesh: THREE.InstancedMesh;
  u: StarUniforms;
  private lay: THREE.InstancedBufferAttribute;
  private lit: THREE.InstancedBufferAttribute;
  constructor(
    ctx: Ctx,
    geo: THREE.BufferGeometry,
    public n: number,
    fire = 0.4,
  ) {
    this.u = { uWet: { value: 0 }, uGrow: { value: 1 }, uFire: { value: fire } };
    const g = geo.clone();
    g.setAttribute('aLay', (this.lay = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)));
    g.setAttribute('aLit', (this.lit = new THREE.InstancedBufferAttribute(new Float32Array(n), 1)));
    this.mesh = new THREE.InstancedMesh(g, starMaterial(ctx, this.u), n);
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) this.hide(i);
  }
  layers(i: number, l: ColorId[]) {
    const id = (k: number) => Math.max(0, COLOR_IDS.indexOf(l[Math.min(k, l.length - 1)] ?? 'silver'));
    this.lay.setXYZW(i, id(0), id(1), id(2), Math.min(3, l.length));
    this.lay.needsUpdate = true;
  }
  glow(i: number, k: number) {
    if (this.lit.getX(i) === k) return;
    this.lit.setX(i, k);
    this.lit.needsUpdate = true;
  }
  put(i: number, x: number, y: number, z: number, r: number, tiltX = 0, yaw = 0, tiltZ = 0, sy = r) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(tiltX, yaw, tiltZ, 'XYZ')), S.set(r, sy, r));
    this.mesh.setMatrixAt(i, M);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  hide(i: number) {
    M.makeScale(0, 0, 0);
    this.mesh.setMatrixAt(i, M);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

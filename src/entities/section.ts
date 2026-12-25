// Крупная половинка звезды в разрезе: ядро и кольца слоёв. Растёт на глазах во время накатки.
import * as THREE from 'three';
import type { ColorId, Ctx } from '../core/types';
import { COLOR_IDS } from '../game/schema';
import { Clock, GLSL_NOISE, after, clamp, easeInOut, follow, head, mesh, noise3, patch } from './kit';
import { FLAME, POWDER } from './starmesh';
const CORE = 0.046,
  LAYER = 0.034;
export class Section {
  group = new THREE.Group();
  private u = {
    uPow: { value: POWDER },
    uHex: { value: FLAME },
    uR: { value: new THREE.Vector4(CORE, 0, 0, 0) },
    uId: { value: new THREE.Vector3() },
    uOn: { value: 0 },
    uWet: { value: 0 },
    uScale: { value: CORE },
  };
  private ball: THREE.Mesh;
  private disc: THREE.Mesh;
  private grow = 0;
  private want = 0;
  private n = 0;
  private on = 0;
  private off = false;
  constructor(
    ctx: Ctx,
    private clock: Clock,
  ) {
    const mat = (cut: boolean) => {
      const m = ctx.mats.powder('silver').clone() as THREE.MeshStandardMaterial;
      m.color.set(0xffffff);
      m.map = null;
      return patch(m, 'section' + cut, s => {
        Object.assign(s.uniforms, this.u);
        head(s, 'vertexShader', 'varying vec3 vO; uniform float uScale;');
        after(s, 'vertexShader', 'begin_vertex', 'vO = position * uScale;');
        head(
          s,
          'fragmentShader',
          `uniform vec3 uPow[10]; uniform vec3 uHex[10]; uniform vec4 uR; uniform vec3 uId; uniform float uOn, uWet;
          varying vec3 vO; vec3 eF; float eW; ${GLSL_NOISE}`,
        );
        // uR: радиус ядра, затем внешние радиусы слоёв изнутри наружу; uId — цвета в том же порядке
        after(
          s,
          'fragmentShader',
          'color_fragment',
          cut
            ? `{ float n = eNoise(vO * 160.), n2 = eNoise(vO * 420. + 3.), r = length(vO.xy) + (eNoise(vO * 70.) - .5) * .0022;
              float w = max(fwidth(r), .0004); vec3 c = vec3(.05, .043, .037) * (.8 + .7 * n); eF = vec3(0.); eW = 0.;
              float lo = uR.x;
              for (int i = 0; i < 3; i++) { float hi = i == 0 ? uR.y : i == 1 ? uR.z : uR.w; if (hi <= lo + 1e-5) break;
                int id = int((i == 0 ? uId.x : i == 1 ? uId.y : uId.z) + .5);
                float k = smoothstep(lo - w, lo + w, r); c = mix(c, uPow[id] * (.78 + .5 * n2), k);
                float edge = exp(-pow((r - lo - .0019) / .0011, 2.)), rim = smoothstep(hi, hi - .004, r) * k;
                c *= 1. - .55 * exp(-pow((r - lo) / .0009, 2.));
                eF = mix(eF, uHex[id] * (.9 * edge + .035 + .1 * step(.85, n2)) * rim, k); lo = hi; }
              diffuseColor.rgb = c; eF *= uOn; }`
            : `{ int id = int((uR.w > uR.z + 1e-5 ? uId.z : uR.z > uR.y + 1e-5 ? uId.y : uId.x) + .5); bool bare = uR.y <= uR.x + 1e-5;
              float n = eNoise(normalize(vO) * 9.), n2 = eNoise(vO * 420.); vec3 c = bare ? vec3(.05, .043, .037) : uPow[id];
              diffuseColor.rgb = c * (.75 + .5 * n2) * mix(1., .65, uWet * n); eF = vec3(0.); eW = uWet * (.6 + .6 * n); }`,
        );
        after(s, 'fragmentShader', 'roughnessmap_fragment', 'roughnessFactor = mix(.92, .25, clamp(eW, 0., 1.));');
        after(s, 'fragmentShader', 'emissivemap_fragment', 'totalEmissiveRadiance += eF;');
      });
    };
    // полушарие смотрит срезом в +Z
    const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + (noise3(x * 4 + 9, y * 4 + 9, z * 4 + 9) - 0.5) * 0.07 * clamp(-z * 6, 0, 1);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    this.ball = mesh(g, mat(false));
    this.disc = mesh(new THREE.CircleGeometry(1, 56), mat(true));
    this.group.add(this.ball, this.disc);
    this.group.visible = false;
    this.group.userData.dynamic = true;
  }
  set(layers: ColorId[] | null, grow = 1) {
    if (!layers) {
      this.off = true;
      return;
    }
    const n = layers.length;
    if (!this.group.visible || this.off) {
      this.off = false;
      this.group.visible = true;
      this.grow = grow;
    }
    if (n !== this.n) this.grow = Math.min(grow, 0.02);
    this.n = n;
    this.want = clamp(grow, 0, 1);
    // хранение снаружи внутрь, рисование изнутри наружу
    const id = (i: number) => (i < n ? COLOR_IDS.indexOf(layers[n - 1 - i]) : 0);
    this.u.uId.value.set(id(0), id(1), id(2));
  }
  wet(k: number) {
    this.u.uWet.value = k;
  }
  update(dt: number) {
    if (!this.group.visible) return;
    this.on = follow(this.on, this.off ? 0 : 1, this.off ? 9 : 6, dt);
    if (this.off && this.on < 0.02) {
      this.group.visible = false;
      this.on = 0;
      return;
    }
    this.grow = follow(this.grow, this.want, 7, dt);
    const n = this.n,
      r = (i: number) => (i < n - 1 ? CORE + LAYER * (i + 1) : i === n - 1 ? CORE + LAYER * (i + this.grow) : 0),
      R = n ? r(n - 1) : CORE;
    this.u.uR.value.set(CORE, n > 0 ? r(0) : 0, n > 1 ? r(1) : 0, n > 2 ? r(2) : 0);
    this.u.uOn.value = this.on;
    this.ball.scale.setScalar(R);
    this.disc.scale.setScalar(R);
    const t = this.clock.t,
      k = easeInOut(clamp(this.on, 0, 1));
    this.group.scale.setScalar(Math.max(0.001, k));
    this.group.rotation.set(-0.42 + Math.sin(t * 0.7) * 0.04, 0.36 + Math.sin(t * 0.5) * 0.1, Math.sin(t * 0.4) * 0.05);
    this.u.uScale.value = R;
  }
}

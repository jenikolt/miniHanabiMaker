// Мелкая жизнь: светлячки, мотыльки у лампы, пылинки в луче, пар чайника. Движение считает шейдер.
import * as THREE from 'three';
import type { Ctx } from '../core/types';
import { ANCHORS } from '../core/layout';
import { groundY } from '../world/ground';
import { rng, smooth } from './kit';
type Mode = 'fly' | 'moth' | 'dust' | 'steam';
const MOVE: Record<Mode, string> = {
  // светлячок: медленная петля, вспышка раз в несколько секунд
  fly: `p += vec3(sin(t*.31+a*6.)*1.1 + sin(t*.83+b*9.)*.3, sin(t*.43+b*7.)*.35 + .2, cos(t*.27+a*8.)*1.1);
    float f = fract(t*(.13+.08*a)+b); glow = smoothstep(0.,.12,f)*smoothstep(.52,.2,f);`,
  // мотылёк: рваные круги у плафона
  moth: `float w = t*(2.2+a*2.4)+b*20.; float r = .1+.1*a+.05*sin(t*3.1+b*9.);
    p += vec3(cos(w)*r + sin(w*2.7)*.03, sin(w*1.3+a*5.)*.1 + sin(t*9.+b*30.)*.012, sin(w)*r); glow = .55+.45*abs(sin(t*31.+b*9.));`,
  dust: `p += vec3(sin(t*.11+a*20.)*.25, mod(b*2.1 - t*.012*(1.+a), 2.1) , cos(t*.09+b*17.)*.25);
    glow = .35+.65*pow(.5+.5*sin(t*(.6+a)+b*30.), 3.);`,
  steam: `float f = fract(t*.23+a); p += vec3(sin(t*1.3+f*5.+b*6.)*.05*f, f*.42, cos(t*1.1+f*4.+b*3.)*.04*f);
    glow = smoothstep(0.,.15,f)*smoothstep(1.,.35,f); grow = .35+f*1.9;`,
};
class Motes {
  points: THREE.Points;
  u = { uT: { value: 0 }, uH: { value: 700 }, uK: { value: 0 }, uC: { value: new THREE.Color() }, uS: { value: 0.01 } };
  constructor(mode: Mode, at: [number, number, number][], color: THREE.Color, size: number, seed: number, additive: boolean) {
    const g = new THREE.BufferGeometry(),
      r = rng(seed);
    g.setAttribute('position', new THREE.Float32BufferAttribute(at.flat(), 3));
    g.setAttribute(
      'aR',
      new THREE.Float32BufferAttribute(
        Float32Array.from({ length: at.length * 2 }, () => r()),
        2,
      ),
    );
    this.u.uC.value.copy(color);
    this.u.uS.value = size;
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `attribute vec2 aR; uniform float uT, uH, uK, uS; varying float vA;
          void main(){ float t = uT, a = aR.x, b = aR.y, glow = 1., grow = 1.; vec3 p = position; ${MOVE[mode]}
            vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; vA = glow * uK;
            gl_PointSize = max(1.4, uS * grow * uH * projectionMatrix[1][1] / -q.z); }`,
        fragmentShader: `varying float vA; uniform vec3 uC; void main(){ float d = length(gl_PointCoord - .5) * 2.;
          float k = ${mode === 'fly' ? 'smoothstep(1., .0, d) * .25 + smoothstep(.3, .12, d)' : 'smoothstep(1., .1, d)'};
          if (k * vA < .004) discard;
          gl_FragColor = vec4(uC, 1.) * ${additive ? 'k * vA' : 'vec4(vec3(1.), k * vA)'}; }`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.points.userData.dynamic = true;
    this.points.visible = false;
  }
  set(k: number, t: number, h: number) {
    this.points.visible = k > 0.01;
    this.u.uK.value = k;
    this.u.uT.value = t;
    this.u.uH.value = h;
  }
}
export class Ambient {
  private yard: Motes;
  private hill: Motes;
  private moths: Motes;
  private dust: Motes;
  private steam_: Motes | null = null;
  constructor(private ctx: Ctx) {
    const r = rng(90),
      fly = new THREE.Color(1.5, 2.6, 0.5),
      low = ctx.quality.level === 0 ? 0.5 : 1,
      list = (n: number, f: () => [number, number, number]) => Array.from({ length: Math.round(n * low) }, f);
    // у веранды и вдоль кромки воды
    this.yard = new Motes(
      'fly',
      list(46, () => {
        const x = -7 + r() * 17,
          z = r() < 0.55 ? -5.2 - r() * 4 : -14.6 - r() * 5;
        return [x, Math.max(groundY(x, z), -4) + 0.25 + r() * 0.8, z];
      }),
      fly,
      0.055,
      3,
      true,
    );
    ctx.group('yard').add(this.yard.points);
    // склон перед парой и под ногами зрителя
    this.hill = new Motes(
      'fly',
      list(60, () => {
        const x = 70 + r() * 18,
          z = 24 + r() * 24;
        return [x, groundY(x, z) + 0.2 + r() * 1.1, z];
      }),
      fly,
      0.075,
      4,
      true,
    );
    ctx.group('hill').add(this.hill.points);
    const L = ANCHORS.lamp,
      shop = ctx.group('workshop');
    this.moths = new Motes(
      'moth',
      list(6, () => [L[0], L[1] - 0.02, L[2]]),
      new THREE.Color(0.85, 0.68, 0.45),
      0.02,
      5,
      false,
    );
    this.dust = new Motes(
      'dust',
      list(110, () => [-0.6 + r() * 3.4, 0.05, -3.1 + r() * 2.6]),
      new THREE.Color(1, 0.9, 0.7),
      0.0055,
      6,
      true,
    );
    shop.add(this.moths.points, this.dust.points);
  }
  /** Пар над носиком чайника. */
  steam(at: THREE.Vector3) {
    this.steam_ = new Motes(
      'steam',
      Array.from({ length: 22 }, () => [at.x, at.y, at.z] as [number, number, number]),
      new THREE.Color(0.8, 0.82, 0.86),
      0.06,
      7,
      false,
    );
    this.ctx.group('workshop').add(this.steam_.points);
  }
  update(t: number) {
    const { env, renderer } = this.ctx,
      h = renderer.domElement.height / 2,
      dark = smooth(0.55, 0.9, env.night);
    if (this.ctx.group('workshop').visible) {
      this.moths.set(env.lamp > 0.2 ? env.lamp * dark : 0, t, h);
      this.dust.set((1 - smooth(0.3, 0.6, env.night)) * 0.4, t, h);
      this.steam_?.set(0.05 * (1 - 0.6 * dark), t, h);
    }
    if (this.ctx.group('yard').visible) this.yard.set(dark, t, h);
    if (this.ctx.group('hill').visible) this.hill.set(dark, t, h);
  }
}

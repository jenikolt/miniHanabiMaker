// Особые материалы экстерьеров: подсвеченные лотками предметы, раскраска по вершинам, качание на ветру вершинным шейдером.
import * as THREE from 'three';
import type { Ctx, MatName } from '../../core/types';

/** Общие значения для всех шейдеров модуля; обновляет createTown. */
export const U = { uT: { value: 0 }, uWind: { value: 0.35 }, uLit: { value: 0 } };
type Std = THREE.MeshStandardMaterial;

/** Дописать шейдер поверх правок художника (они остаются в клоне). */
function extend(m: THREE.Material, key: string, f: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  const before = m.onBeforeCompile,
    was = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, U);
    f(s);
  };
  m.customProgramCacheKey = () => was + '|' + key;
  return m;
}
const HEAD = 'uniform float uT;\nuniform float uWind;\n';
/** Подвешенное: точка подвеса в начале координат экземпляра, качается маятником. */
export const hang = (m: THREE.Material, amp = 1) =>
  extend(m, 'hang' + amp, s => {
    // aLook — номер рисунка на листе фонарей
    s.vertexShader = (HEAD + 'attribute float aLook;\n' + s.vertexShader).replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      vMapUv.x += aLook * 0.25;
      vEmissiveMapUv.x += aLook * 0.25;`,
    );
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 hp = instanceMatrix[3].xyz; float ph = hp.x * 1.7 + hp.z * 2.3;
        float a = uWind * ${amp.toFixed(2)} * (0.11 * sin(uT * 1.9 + ph) + 0.05 * sin(uT * 3.1 + ph * 1.7)),
              b = uWind * ${amp.toFixed(2)} * 0.09 * sin(uT * 1.4 + ph * 0.6 + 1.0);
        transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy;
        transformed.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * transformed.yz; }
      #endif`,
    );
  });
/** Растущее: сгибается тем сильнее, чем выше вершина. h — высота, на которой размах полный. */
export const bend = (m: THREE.Material, h: number, amp = 0.12) =>
  extend(m, 'bend' + h + '_' + amp, s => {
    s.vertexShader = (HEAD + s.vertexShader).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 hp = instanceMatrix[3].xyz; float k = clamp(transformed.y / ${h.toFixed(2)}, 0.0, 1.3), ph = hp.x * 0.7 + hp.z * 0.9;
        k *= k * uWind * ${amp.toFixed(3)};
        transformed.x += k * (1.2 + sin(uT * 1.3 + ph) + 0.4 * sin(uT * 3.7 + ph * 3.0));
        transformed.z += k * 0.6 * sin(uT * 1.1 + ph * 1.4); }
      #endif`,
    );
  });
/** Товар под лампой лотка: ночью собственный цвет слегка светится тёплым, без источников света. */
export const lit = (m: THREE.Material, k: number, tint = 0xffc98a) => {
  const c = new THREE.Color(tint).multiplyScalar(k);
  return extend(m, 'lit' + k + '_' + tint, s => {
    s.fragmentShader = ('uniform float uLit;\n' + s.fragmentShader).replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * uLit * vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)});`,
    );
  });
};

export class Mats {
  private bank = new Map<string, THREE.Material>();
  constructor(private ctx: Ctx) {}
  once<T extends THREE.Material>(key: string, make: () => T): T {
    let m = this.bank.get(key);
    if (!m) {
      m = make();
      m.name = 'dec2:' + key;
      this.bank.set(key, m);
    }
    return m as T;
  }
  /** Чистая копия без карт: цвет берётся из вершин или из переданной карты. */
  plain(rough: number, metal = 0) {
    const m = this.ctx.mats.get('clothWhite').clone() as Std;
    m.color.set(0xffffff);
    m.map = m.normalMap = m.roughnessMap = m.metalnessMap = m.aoMap = m.bumpMap = m.emissiveMap = m.alphaMap = null;
    m.emissive?.set(0);
    m.transparent = false;
    m.alphaTest = 0;
    m.side = THREE.FrontSide;
    m.roughness = rough;
    m.metalness = metal;
    return m;
  }
  /** Всё мелкое цветное — один материал, цвет в вершинах; glow — насколько ночью подсвечено лотком. */
  paint(glow = 0, rough = 0.62) {
    return this.once(`paint${glow}_${rough}`, () => {
      const m = this.plain(rough);
      m.vertexColors = true;
      m.side = THREE.DoubleSide;
      return glow ? lit(m, glow) : m;
    });
  }
  /** Голубовато-зелёное бутылочное стекло. */
  bottle(glow = 0) {
    return this.once('bottle' + glow, () => {
      const m = this.ctx.mats.get('glass').clone() as Std;
      m.color.set(0x5fae9c);
      m.opacity = 0.42;
      return glow ? lit(m, glow * 0.4, 0xd8ffe8) : m;
    });
  }
  /** Вода в кадках и вёдрах: тёмная, гладкая, ловит отблеск. */
  water() {
    return this.once('water', () => {
      const m = this.plain(0.05);
      m.color.set(0x0c1a20);
      return m;
    });
  }
  /** Библиотечный материал, подсвеченный лотком. */
  lit(n: MatName, glow: number) {
    return this.once(`lit-${n}-${glow}`, () => lit(this.ctx.mats.get(n).clone(), glow));
  }
}

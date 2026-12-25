// Общие величины света: один массив vec4 на все материалы, небо и воду. Меняет lights.ts раз в кадр, шейдеры читают.
import * as THREE from 'three';
/** Вектор, который не копируется при клонировании униформ: все материалы смотрят на одну ячейку. */
class Cell extends THREE.Vector4 {
  override clone(): this {
    return this;
  }
}
export const ART = Array.from({ length: 18 }, () => new Cell());
/** Ячейки: 0..3 залп (место, радиус), 4..7 залп (цвет·сила, сила), дальше — по именам. */
export const A = { ZEN: 8, HOR: 9, SIDE: 10, SUN: 11, KEY: 12, FLAG: 13, LANT: 14, ROOM: 15, GLOWSUM: 16, FOG: 17 } as const;
export const artUniform = { value: ART };
/** Отражение: общая ссылка на текстуру зеркала и её матрицу. */
export const mirror = { tex: { value: null as THREE.Texture | null }, matrix: { value: new THREE.Matrix4() } };
/** Текстура, которую не клонируют вместе с униформами. */
export function sharedTexture(t: THREE.Texture) {
  t.clone = () => t as any;
  return t;
}

// Склейка неподвижной геометрии по материалам: сотни предметов → единицы вызовов отрисовки.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** Объекты с userData.dynamic (и их потомки), InstancedMesh, SkinnedMesh, прозрачные и невидимые не трогаются. cell — размер ячейки для отсечения. */
export function bake(root: THREE.Group, cell = 0, zone?: (box: THREE.Box3) => string) {
  const box = new THREE.Box3();
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    bins = new Map<string, { mat: THREE.Material; geo: THREE.BufferGeometry[]; cast: boolean; recv: boolean; zone: string }>(),
    dead: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => {
    if (o.userData.dynamic || !o.visible) return;
    const m = o as THREE.Mesh;
    if (
      m.isMesh &&
      !(m as any).isInstancedMesh &&
      !(m as any).isSkinnedMesh &&
      !Array.isArray(m.material) &&
      !m.material.transparent &&
      !(m.material as any).isShaderMaterial &&
      m.renderOrder === 0
    ) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      for (const k of Object.keys(g.attributes)) {
        const a = g.attributes[k] as THREE.BufferAttribute;
        if ((a as any).isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) {
          const f = new Float32Array(a.count * a.itemSize);
          for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j);
          g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
        }
      }
      g.morphAttributes = {};
      const mx = inv.clone().multiply(m.matrixWorld);
      g.applyMatrix4(mx);
      if (mx.determinant() < 0)
        for (const k of Object.keys(g.attributes)) {
          const a = g.attributes[k];
          for (let i = 0; i < a.count; i += 3)
            for (let j = 0; j < a.itemSize; j++) {
              const q = a.getComponent(i, j);
              a.setComponent(i, j, a.getComponent(i + 1, j));
              a.setComponent(i + 1, j, q);
            }
        }
      const z = zone ? zone((g.computeBoundingBox(), box.copy(g.boundingBox!))) : '';
      const p = mx.elements,
        sig = Object.keys(g.attributes)
          .sort()
          .map(k => k + g.attributes[k].itemSize)
          .join(),
        key = [
          m.material.uuid,
          m.castShadow,
          m.receiveShadow,
          sig,
          z,
          cell ? Math.floor(p[12] / cell) + ',' + Math.floor(p[14] / cell) : '',
        ].join('|');
      const b = bins.get(key);
      b ? b.geo.push(g) : bins.set(key, { mat: m.material, geo: [g], cast: m.castShadow, recv: m.receiveShadow, zone: z });
      dead.push(m);
    }
    [...o.children].forEach(walk);
  };
  [...root.children].forEach(walk);
  for (const m of dead) {
    if (!m.children.length) m.removeFromParent();
    else {
      m.geometry = new THREE.BufferGeometry();
      m.castShadow = false;
      m.layers.disableAll();
    }
  }
  for (const b of bins.values()) {
    const g = b.geo.length > 1 ? mergeGeometries(b.geo) : b.geo[0];
    if (!g) {
      console.warn('Склейка не удалась', b.mat.name);
      continue;
    }
    const m = new THREE.Mesh(g, b.mat);
    m.castShadow = b.cast;
    m.receiveShadow = b.recv;
    m.matrixAutoUpdate = false;
    m.name = 'baked:' + b.mat.name;
    m.userData.zone = b.zone;
    root.add(m);
    if (b.geo.length > 1) b.geo.forEach(q => q.dispose());
  }
}

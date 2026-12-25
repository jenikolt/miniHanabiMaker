// Грани, лежащие ровно на границах освещения «комната / веранда / улица» (src/art/glsl.ts): на них свет мерцает.
// node tools/shot.mjs --pose=room --eval="$(cat qa/planes.js)"   пустой список — всё хорошо. NUDGE — сдвиг по нормали, как в shade.ts
(() => {
  const NUDGE = window.__nudge ?? 0.012,
    T = __hanabi.THREE,
    R = { x: [-3.83, 3.83], y: [-0.5, 4.0], z: [-3.04, 3.03] },
    Q = { x: [-1.3, 3.8], y: [-0.5, 3.0], z: [-4.55, -3.04] },
    out = {},
    v = [0, 1, 2].map(() => new T.Vector3()),
    e = new T.Vector3(),
    f = new T.Vector3(),
    mx = new T.Matrix4(),
    im = new T.Matrix4();
  __hanabi.ctx.scene.traverse(m => {
    const p = m.isMesh && m.geometry.attributes.position;
    if (!p || !m.material?.isMeshStandardMaterial || /^area:(town|far|hill|barge|street|bridge|boat|river)/.test(m.parent?.name)) return;
    const ix = m.geometry.index,
      n = ix ? ix.count : p.count,
      N = m.isInstancedMesh ? m.count : 1;
    if (n * N > 2e6) return;
    for (let k = 0; k < N; k++) {
      mx.copy(m.matrixWorld);
      if (m.isInstancedMesh) (m.getMatrixAt(k, im), mx.multiply(im));
      for (let i = 0; i < n; i += 3) {
        v.forEach((w, j) => w.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(mx));
        e.subVectors(v[1], v[0]).cross(f.subVectors(v[2], v[0]));
        const area = e.length() / 2;
        if (area < 1e-5) continue;
        e.normalize();
        for (const [zone, B] of [
          ['комната', R],
          ['веранда', Q],
        ])
          for (const a of 'xyz') {
            if (Math.abs(e[a]) < 0.9999) continue;
            const c = v[0][a] + e[a] * NUDGE;
            for (const b of B[a]) {
              if (Math.abs(c - b) > 2e-4) continue;
              // грань должна хотя бы частью лежать внутри зоны по двум другим осям
              if (![...'xyz'].every(o => o === a || (Math.max(...v.map(w => w[o])) > B[o][0] && Math.min(...v.map(w => w[o])) < B[o][1])))
                continue;
              const key = `${zone} ${a}=${b}: ${m.name || m.parent?.name} [${m.parent?.name}]`;
              out[key] = +((out[key] ?? 0) + area).toFixed(4);
            }
          }
      }
    }
  });
  return out;
})();

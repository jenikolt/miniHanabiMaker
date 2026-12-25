// Вес сцены по областям: node tools/shot.mjs --night=1 --eval="$(cat qa/weight.js)"
(() => {
  const out = {};
  for (const [k, g] of __hanabi.stage.groups) {
    let t = 0, c = 0, sh = 0;
    const top = [];
    g.traverse(o => {
      if (!o.isMesh && !o.isPoints) return;
      const q = o.geometry, n = (((q.index ? q.index.count : q.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1)) | 0;
      t += n; c++; if (o.castShadow) sh += n;
      top.push([n, (o.name || o.parent?.name || o.material.name || '?') + (o.isInstancedMesh ? '×' + o.count : '')]);
    });
    out[k] = `${(t / 1000) | 0}к, сеток ${c}, в тени ${(sh / 1000) | 0}к: ` + top.sort((a, b) => b[0] - a[0]).slice(0, 7).map(x => `${x[1]} ${(x[0] / 1000) | 0}к`).join(', ');
  }
  return out;
})()

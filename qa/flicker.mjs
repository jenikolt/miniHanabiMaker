// Мерцание: кадры с микросдвигом камеры, карта разброса яркости. node qa/flicker.mjs --pose=room --look=0.55,0.02 [--fov=22] [--night=1] [--shadow=0] [--still]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { attach, slot } from '../tools/page.mjs';
import { bundle } from '../tools/bundle.mjs';
const a = Object.fromEntries(process.argv.slice(2).map(s => (m => [m[1], m[2] || '1'])(s.match(/^--([^=]+)=?(.*)$/)))),
  built = await bundle({}),
  free = await slot(),
  b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
  });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', e => console.log(e.message));
  await attach(p, built);
  await p.goto(`http://qa.local/?qa&quality=${a.quality ?? 2}`);
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  const r = await p.evaluate(
    async ([pose, look, fov, night, shadow, still, js]) => {
      const P = __hanabi,
        c = P.ctx,
        cv = document.getElementById('scene');
      if (night) P.night(+night);
      await c.rig.go(pose, { instant: true });
      const [ax, ay] = look.split(',').map(Number);
      c.rig.look(ax, ay);
      P.step(1 / 30, 30);
      if (js) await eval(`(async()=>{${js}})()`);
      const cam = c.camera,
        pos = cam.position.clone(),
        q = cam.quaternion.clone(),
        old = c.rig.update;
      let n = 0;
      c.rig.update = function (dt) {
        cam.position.copy(pos);
        cam.quaternion.copy(q);
        // сдвиг на доли миллиметра и доли пикселя: честная картинка почти не меняется
        if (!still) ((cam.position.x += 0.0004 * ((n * 7) % 5)), (cam.position.y += 0.0003 * ((n * 3) % 5)));
        if (fov) P.stage.fov = +fov;
        P.stage.applyFov();
        cam.updateMatrixWorld();
      };
      if (shadow === '0') c.scene.traverse(o => o.isDirectionalLight && (o.castShadow = false));
      const W = 1280,
        H = 720,
        t = document.createElement('canvas');
      t.width = W;
      t.height = H;
      const g = t.getContext('2d', { willReadFrequently: true }),
        lo = new Float32Array(W * H).fill(999),
        hi = new Float32Array(W * H);
      let first = '';
      for (n = 0; n < 14; n++) {
        P.step(1 / 30, 1);
        g.drawImage(cv, 0, 0, W, H);
        if (!n) first = t.toDataURL('image/png');
        const d = g.getImageData(0, 0, W, H).data;
        for (let i = 0; i < W * H; i++) {
          const y = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
          if (y < lo[i]) lo[i] = y;
          if (y > hi[i]) hi[i] = y;
        }
      }
      const out = g.createImageData(W, H);
      let bad = 0;
      for (let i = 0; i < W * H; i++) {
        const k = hi[i] - lo[i];
        if (k > 24) bad++;
        out.data[i * 4] = Math.min(255, k * 5);
        out.data[i * 4 + 1] = lo[i] * 0.35;
        out.data[i * 4 + 2] = lo[i] * 0.35;
        out.data[i * 4 + 3] = 255;
      }
      g.putImageData(out, 0, 0);
      c.rig.update = old;
      return { bad, first, map: t.toDataURL('image/png') };
    },
    [a.pose ?? 'room', a.look ?? '0,0', a.fov ?? '', a.night ?? '', a.shadow ?? '', !!a.still, a.js ?? ''],
  );
  const save = (f, u) => writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')),
    n = 'qa/shots/' + (a.name ?? 'flicker');
  save(n + '.png', r.first);
  save(n + '-map.png', r.map);
  console.log(`${a.name ?? ''} мерцает точек: ${r.bad}`);
} finally {
  await b.close();
  free();
}

// Куда уходит процессор: профиль кадров неминифицированной сборки. node qa/cpu.mjs [--pose=room] [--night=1] [--quality=1] [--n=240]
import { chromium } from 'playwright-core';
import { attach, slot } from '../tools/page.mjs';
import { bundle } from '../tools/bundle.mjs';
const a = Object.fromEntries(process.argv.slice(2).map(s => (m => [m[1], m[2] || '1'])(s.match(/^--([^=]+)=?(.*)$/)))),
  built = await bundle({}),
  free = await slot?.(),
  b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
  });
try {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await attach(p, built);
  await p.goto(`http://qa.local/?qa&quality=${a.quality ?? 1}`);
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  await p.evaluate(
    ([pose, night]) => {
      if (night) __hanabi.night(+night);
      return __hanabi.ctx.rig.go(pose, { instant: true });
    },
    [a.pose ?? 'room', a.night],
  );
  await p.evaluate(() => __hanabi.step(1 / 60, 30));
  const c = await p.context().newCDPSession(p);
  await c.send('Profiler.enable');
  await c.send('Profiler.setSamplingInterval', { interval: 200 });
  await c.send('Profiler.start');
  const n = +(a.n ?? 240),
    ms = await p.evaluate(n => {
      const t = performance.now();
      for (let i = 0; i < n; i++) __hanabi.step(1 / 60, 1);
      return performance.now() - t;
    }, n),
    { profile } = await c.send('Profiler.stop');
  const by = new Map(profile.nodes.map(x => [x.id, x])),
    self = new Map(),
    total = new Map(),
    parent = new Map();
  for (const x of profile.nodes) for (const k of x.children ?? []) parent.set(k, x.id);
  profile.samples.forEach((id, i) => {
    const d = profile.timeDeltas[i] / 1000,
      name = x => x.callFrame.functionName + ':' + x.callFrame.lineNumber,
      seen = new Set();
    self.set(name(by.get(id)), (self.get(name(by.get(id))) ?? 0) + d);
    for (let q = id; q; q = parent.get(q)) {
      const k = name(by.get(q));
      if (!seen.has(k)) total.set(k, (total.get(k) ?? 0) + d);
      seen.add(k);
    }
  });
  const top = (m, k) =>
    [...m]
      .sort((x, y) => y[1] - x[1])
      .slice(0, k)
      .map(([f, t]) => `${(t / n).toFixed(2)} ${f}`)
      .join('\n  ');
  console.log(
    `${(ms / n).toFixed(2)} мс на кадр, программ ${await p.evaluate(() => __hanabi.stage.renderer?.info?.programs?.length ?? '?')}\nвместе с вложенными:\n  ${top(total, 38)}\nсами:\n  ${top(self, 18)}`,
  );
} finally {
  await b.close();
  await free?.();
}

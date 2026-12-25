// Цена игры: живой цикл в готовой сборке dist/site, комната, укладка и большой залп. node qa/profile.mjs [--quality=2] [--touch] [--cpu=4] [--dpr=3]
// Сначала node tools/build.mjs. --cpu — замедление процессора средствами Chrome (телефон ≈ 4).
import { chromium } from 'playwright-core';
import { serve } from '../tools/serve.mjs';
const a = Object.fromEntries(process.argv.slice(2).map(s => (m => [m[1], m[2] || '1'])(s.match(/^--([^=]+)=?(.*)$/)))),
  s = await serve(),
  b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
  });
try {
  const ctx = await b.newContext({
      viewport: a.touch ? { width: 844, height: 390 } : { width: 1600, height: 900 },
      deviceScaleFactor: +(a.dpr ?? (a.touch ? 3 : 1)),
      hasTouch: !!a.touch,
      isMobile: !!a.touch,
    }),
    p = await ctx.newPage(),
    bad = [];
  p.on('pageerror', e => bad.push(e.message));
  p.on('console', m => m.type() === 'error' && bad.push(m.text()));
  p.on('requestfailed', r => bad.push('запрос ' + r.url()));
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${s.address().port}/?live&quality=${a.quality ?? (a.touch ? 1 : 2)}`);
  const cdp = await ctx.newCDPSession(p);
  if (a.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +a.cpu });
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  console.log(`загрузка ${((Date.now() - t0) / 1000).toFixed(1)} с`);
  await p.locator('#go').click();
  const help = p.locator('.help .btn');
  if (await help.isVisible().catch(() => false)) await help.click();
  await p.waitForTimeout(1500);
  await cdp.send('Performance.enable');
  const busy = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value,
    part = async (name, act) => {
      const f0 = await p.evaluate(() => [__hanabi.frames, __hanabi.perf.cpu, performance.now()]),
        c0 = await busy();
      await act();
      await p.waitForTimeout(6000);
      const f1 = await p.evaluate(() => [__hanabi.frames, __hanabi.perf.cpu, performance.now(), __hanabi.stage.scale]),
        c1 = await busy(),
        sec = (f1[2] - f0[2]) / 1000,
        n = f1[0] - f0[0];
      console.log(
        `${name}: ${(n / sec).toFixed(0)} к/с, ${((f1[1] - f0[1]) / n).toFixed(1)} мс процессора на кадр, поток занят ${(((c1 - c0) / sec) * 100).toFixed(0)}%, масштаб ${f1[3].toFixed(2)}`,
      );
    };
  await p.evaluate(() => {
    const st = (layers, effect) => ({ id: layers.join() + effect, name: 'п', layers, effect, even: 0.95 }),
      craft = { round: 0.95, straight: 0.95, fade: 0.95, fuse: 0.5 },
      slots = [...Array(49).keys()].map(i => (i < 24 ? 0 : i < 40 ? 1 : 2));
    __game.save.shells = [
      {
        id: '1',
        name: 'А',
        stars: [st(['red', 'gold'], 'kiku'), st(['blue'], 'botan'), st(['silver'], 'glitter')],
        slots,
        tail: 'gold',
        craft,
        ribbon: 'red',
      },
      {
        id: '2',
        name: 'Б',
        stars: [st(['gold'], 'kamuro'), st(['violet'], 'senrin'), st(['pink'], 'crackle')],
        slots,
        tail: 'silver',
        craft,
        ribbon: 'gold',
      },
    ];
  });
  await part('комната, первые секунды', async () => {});
  await part('комната, покой', async () => {});
  await part('ночь, залпы без остановки', async () => {
    await p.evaluate(() => {
      __hanabi.night(1);
      __game.go('show');
    });
    await p.waitForTimeout(3000);
    await p.evaluate(v => {
      const c = __hanabi.ctx;
      if (v) c.rig.go(v, { instant: true });
      const s = __game.save.shells;
      for (let i = 0; i < 6; i++)
        c.fire.launch({ shell: s[i % 2], facing: c.camera.position.clone(), apex: new __hanabi.THREE.Vector3(i * 24 - 60, 72, -210) });
      c.fire.starmine('fan', { sec: 8 });
      c.fire.starmine('niagara', { sec: 10 });
    }, a.view ?? '');
    await p.waitForTimeout(2500);
  });
  const bytes = await p.evaluate(() => performance.getEntriesByType('resource').reduce((n, r) => n + r.transferSize, 0));
  console.log(
    `передано ${(bytes / 1048576).toFixed(1)} МБ; сервис-воркер: ${await p.evaluate(async () => !!(await navigator.serviceWorker?.getRegistration()))}`,
  );
  if (bad.length) console.log('ОШИБКИ', [...new Set(bad)].slice(0, 6));
} finally {
  await b.close();
  s.close();
}

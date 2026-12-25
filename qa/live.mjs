// Опубликованная страница: первый вход с телефона, отсутствие ошибок, сервис-воркер. node qa/live.mjs
import { chromium } from 'playwright-core';
const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
  }),
  p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(),
  bad = [];
p.on('pageerror', e => bad.push(e.message));
p.on('response', r => r.status() >= 400 && bad.push(r.status() + ' ' + r.url()));
p.on('console', m => m.type() === 'error' && bad.push(m.text()));
try {
  const t = Date.now();
  await p.goto('https://jenikolt.github.io/miniHanabiMaker/');
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  console.log(`загрузка ${((Date.now() - t) / 1000).toFixed(1)} с`);
  await p.locator('#go').tap();
  await p.locator('.help .btn').tap({ timeout: 5000 });
  await p.waitForTimeout(3000);
  console.log(
    'игра началась:',
    await p.evaluate(() => document.body.classList.contains('play')),
    '; сервис-воркер:',
    await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())),
  );
  await p.screenshot({ path: 'qa/shots/live.png' });
} finally {
  console.log(bad.length ? 'ОШИБКИ ' + [...new Set(bad)].join('\n') : 'без ошибок');
  await b.close();
}

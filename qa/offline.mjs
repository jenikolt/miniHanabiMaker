// Готовая сборка: сервис-воркер, запуск без сети, автономный файл, экран авторов. Сначала node tools/build.mjs.
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { serve } from '../tools/serve.mjs';
import { ROOT } from '../tools/bundle.mjs';
const s = await serve(),
  url = `http://127.0.0.1:${s.address().port}/`,
  b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
  });
let bad = 0;
const check = (n, ok, x = '') => (console.log(ok ? '✓' : '✗', n, x), ok || bad++),
  ready = p => p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 45000 });
try {
  const c = await b.newContext(),
    p = await c.newPage();
  await p.goto(url);
  await ready(p);
  await p.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated', null, {
    timeout: 30000,
  });
  await p.close();
  // первый вход с телефона: подсказка по жестам открывается поверх заставки, закрывается касанием, игра начинается
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const t = await (await b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage();
    await t.goto(url);
    await ready(t);
    await t.locator('#go').tap({ timeout: 5000 });
    const tap = await t
      .locator('.help .btn')
      .tap({ timeout: 5000 })
      .then(
        () => '',
        () => 'кнопка подсказки не нажимается',
      );
    check(`первый вход с телефона ${width}×${height}`, !tap && (await t.evaluate(() => document.body.classList.contains('play'))), tap);
    await t.context().close();
  }
  s.close();
  s.closeAllConnections();
  const q = await c.newPage(),
    err = [];
  q.on('pageerror', e => err.push(e.message));
  q.on('console', m => /недоступ|не собрался/.test(m.text()) && err.push(m.text()));
  await q.goto(url);
  await ready(q);
  const audio = await q.evaluate(async () => (await fetch('icons/icon-192.png')).ok);
  check('без сети игра запускается, файлы в кэше', audio && !err.length, err.join('; '));
  await q.locator('#go').click();
  await q.keyboard.press('KeyM');
  await q.locator('.menu .btn', { hasText: 'Авторы' }).click();
  const t = await q.locator('.credits').textContent();
  check('экран авторов', t.length > 200, t.length + ' знаков');
  const f = await (await b.newContext()).newPage(),
    e2 = [];
  f.on('pageerror', e => e2.push(e.message));
  f.on('console', m => /недоступ|не собрался/.test(m.text()) && e2.push(m.text()));
  await f.goto(pathToFileURL(path.join(ROOT, 'dist/miniHanabiMaker.html')).href);
  await ready(f);
  check('автономный файл открывается с диска', !e2.length, e2.join('; '));
} catch (e) {
  check('сбой', false, e.message.slice(0, 300));
} finally {
  await b.close();
  s.close();
}
process.exitCode = bad ? 1 : 0;

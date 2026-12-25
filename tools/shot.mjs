// Снимок игры в Chrome на видеокарте. Цикл не крутится: кадры считает step(), поэтому CPU почти не занят. Не больше двух браузеров на команду.
// node tools/shot.mjs --name=art-bench --pose=bench --night=0 --only=world,workshop,entities --t=1 --size=1280x720 --quality=2 --eval="__hanabi.ctx.env"
// --pose=bench | --pose="window;street;hill" — позы из layout.ts (несколько → name-window.png …). --cam=x,y,z,tx,ty,tz[;…] — свободная камера (--fov=, --show=yard,river — какие области видны; иначе все)
// --t — сколько секунд прожить до снимка; --frames="0.4;1.2;2" — серия снимков через столько секунд (накопительно, удобно для залпа)
// --env="lamp=1,lanterns=1,wet=1"; --js=код до съёмки (async; P=__hanabi, c=ctx); --touch — телефон; --hud — игра начата, виден интерфейс
import { chromium } from 'playwright-core';
import { mkdirSync, openSync, closeSync, rmSync, statSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { bundle, html, ROOT } from './bundle.mjs';
const a = Object.fromEntries(
    process.argv.slice(2).map(s => {
      const m = s.match(/^--([^=]+)=?([\s\S]*)$/);
      return [m[1], m[2] || '1'];
    }),
  ),
  [w, h] = (a.size ?? '1280x720').split('x').map(Number),
  name = a.name ?? 'shot';
const { js, css } = await bundle({ only: a.only?.split(',') });
let lock;
for (let i = 0; !lock; i++) {
  for (const n of [0, 1]) {
    const f = path.join(ROOT, '.slot' + n);
    try {
      closeSync(openSync(f, 'wx'));
      lock = f;
      break;
    } catch {
      try {
        if (Date.now() - statSync(f).mtimeMs > 100e3) rmSync(f, { force: true });
      } catch {
        /* уже свободен */
      }
    }
  }
  if (!lock) {
    if (i > 400) throw new Error('очередь снимков не двигается');
    await new Promise(r => setTimeout(r, 300));
  }
}
let b;
try {
  b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
  });
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: !!a.touch, isMobile: !!a.touch });
  p.on('pageerror', e => console.log('ОШИБКА', e.stack?.slice(0, 900)));
  p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 700)));
  await p.route('http://qa.local/**', r => {
    const u = new URL(r.request().url()).pathname;
    if (u === '/')
      return r.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: html({ head: `<style>${css}</style>`, script: '<script src="/app.js"></script>' }),
      });
    if (u === '/app.js') return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: js });
    const f = path.join(ROOT, 'assets', u);
    return existsSync(f) && statSync(f).isFile() ? r.fulfill({ body: readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await p.goto(`http://qa.local/?qa&quality=${a.quality ?? 2}`);
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  const pairs = v => Object.fromEntries((v ?? '').split(',').filter(Boolean).map(q => q.split('=')).map(([k, n]) => [k, +n]));
  await p.evaluate(
    ({ env, hud, night }) => {
      const P = window.__hanabi;
      if (night !== undefined) {
        P.night(+night);
        P.ctx.env.lamp = P.ctx.env.lanterns = +night > 0.55 ? 1 : 0;
      }
      Object.assign(P.ctx.env, env);
      if (hud) document.getElementById('go').click();
      else for (const id of ['intro', 'hud', 'fade', 'spots']) document.getElementById(id).style.display = 'none';
    },
    { env: pairs(a.env), hud: a.hud, night: a.night },
  );
  const shots = a.cam
    ? a.cam.split(';').map((cam, i, l) => ({ cam, tag: l.length > 1 ? '-' + (i + 1) : '' }))
    : (a.pose ?? 'title').split(';').map((pose, i, l) => ({ pose, tag: l.length > 1 ? '-' + pose : '' }));
  mkdirSync(path.join(ROOT, 'qa/shots'), { recursive: true });
  let first = true;
  for (const s of shots) {
    await p.evaluate(
      async ({ cam, pose, fov, show, hud }) => {
        const P = window.__hanabi,
          c = P.ctx;
        if (pose && !hud) await c.rig.go(pose, { instant: true });
        if (cam) {
          const [x, y, z, tx, ty, tz] = cam.split(',').map(Number),
            on = show?.split(',');
          c.rig.update = () => {
            for (const [k, g] of P.stage.groups) g.visible = on ? on.includes(k) : true;
            P.stage.fov = fov || 60;
            c.camera.near = 0.05;
            P.stage.applyFov();
            c.camera.position.set(x, y, z);
            c.camera.lookAt(tx, ty, tz);
            c.camera.updateMatrixWorld();
          };
        }
      },
      { cam: s.cam, pose: s.pose, fov: +(a.fov ?? 0), show: a.show, hud: a.hud && !a.pose },
    );
    if (a.js && first) await p.evaluate(`(async()=>{const P=__hanabi,c=P.ctx;${a.js}})()`);
    first = false;
    const times = a.frames ? a.frames.split(';').map(Number) : [+(a.t ?? 0.7)];
    for (const [i, t] of times.entries()) {
      const info = await p.evaluate(async t => {
        const n = Math.max(1, Math.round(t * 30));
        for (let k = 0; k < n - 1; k += 15) {
          for (let j = 0; j < Math.min(15, n - 1 - k); j++) window.__hanabi.tick(1 / 30);
          await new Promise(r => setTimeout(r)); // обещания игры успевают выполниться
        }
        return window.__hanabi.step(1 / 30, 1);
      }, t);
      const out = path.join(ROOT, 'qa/shots', `${name}${s.tag}${times.length > 1 ? '-f' + (i + 1) : ''}.png`);
      await p.screenshot({ path: out });
      console.log(out, JSON.stringify(info));
    }
  }
  if (a.eval) console.log('eval →', JSON.stringify(await p.evaluate(a.eval)));
} catch (e) {
  console.log('СБОЙ', e.message.slice(0, 900));
  process.exitCode = 1;
} finally {
  await b?.close();
  rmSync(lock, { force: true });
}

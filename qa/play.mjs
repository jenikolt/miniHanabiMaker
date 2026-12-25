// Сквозная проверка: письмо → накатка → сушка → укладка → оклейка → полка → залп → финал. Время идёт через tick(), поэтому быстро.
// node qa/play.mjs [--size=390x844 --touch] [--part=game|views|finale] [--quality=1]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { bundle, ROOT } from '../tools/bundle.mjs';
import { attach, slot } from '../tools/page.mjs';
const a = Object.fromEntries(
    process.argv
      .slice(2)
      .map(s => s.replace(/^--/, '').split('='))
      .map(([k, v]) => [k, v ?? '1']),
  ),
  [w, h] = (a.size ?? '1280x720').split('x').map(Number),
  tag = `play-${w}x${h}`,
  out = path.join(ROOT, 'qa/shots'),
  errors = [];
mkdirSync(out, { recursive: true });
const built = await bundle({ only: a.only?.split(',') }),
  free = await slot();
let b;
const t0 = Date.now();
try {
  b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'],
  });
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: !!a.touch, isMobile: !!a.touch });
  p.on('pageerror', e => errors.push(e.stack?.slice(0, 500)));
  p.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 400)));
  p.on('response', r => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()));
  await attach(p, built);
  await p.goto(`http://qa.local/?qa&quality=${a.quality ?? 2}`);
  await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 60000 });
  const run = (sec, until = '') =>
      p.evaluate(
        async ([sec, until]) => {
          const f = until ? new Function('g', 'return ' + until) : null;
          for (let t = 0; t < sec; t += 1 / 30) {
            __hanabi.tick(1 / 30);
            if (Math.round(t * 30) % 4 === 0) await new Promise(r => setTimeout(r));
            if (f && f(__game)) return true;
          }
          return !f;
        },
        [sec, until],
      ),
    shot = async n => {
      await p.evaluate(() => __hanabi.step(1 / 60, 1));
      await p.screenshot({ path: path.join(out, `${tag}-${n}.png`) });
    },
    must = (ok, text) => {
      console.log(ok ? '  да ' : '  НЕТ', text);
      if (!ok) errors.push('не выполнено: ' + text);
    },
    click = async (text, scope = 'body') => {
      const l = p.locator(`${scope} button:visible`, { hasText: text }).first();
      await l.click({ timeout: 4000 });
    },
    small = () =>
      p.evaluate(() =>
        [...document.querySelectorAll('button,select')]
          .filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden')
          .map(e => ({ t: e.textContent.trim().slice(0, 20), r: e.getBoundingClientRect() }))
          .filter(e => e.r.height < 43 || e.r.width < 40)
          .map(e => `${e.t} ${e.r.width | 0}×${e.r.height | 0}`),
      );
  await shot('0-title');
  await click(/мастерскую|Начать/, '#starts');
  if (a.touch) await p.evaluate(() => document.querySelector('.panel .btn')?.click());
  await run(3);
  await shot('1-room');
  if ((a.part ?? 'game') === 'game') {
    await click('Письма', '#spots');
    await shot('2-letter');
    await click('Взять заказ');
    await run(0.4);
    await click('Накатать звёзды', '#spots');
    await run(3);
    const batch = async (colors, effect) => {
      await p.locator('#dock .chip', { hasText: effect }).click();
      for (const c of colors) {
        await p.locator(`#dock .sw[data-c=${c}]`).click();
        await run(3, 'document.querySelector(".roll.turning")');
        await p.keyboard.down('Space');
        await run(3);
        if (c === colors[0]) await shot('3-roll-' + c);
        await run(14, '!document.querySelector(".roll.turning")');
        await p.keyboard.up('Space');
      }
      await click('Готово', '#dock');
      await run(4, 'document.querySelector(".after")');
    };
    await batch(['red'], 'Пион');
    await click('Накатать ещё', '#dock');
    await batch(['red', 'gold'], 'Хризантема');
    must((await p.evaluate(() => __game.save.draft.stars.length)) === 2, 'две партии накатаны');
    await shot('4-batches');
    await click('На просушку', '#dock');
    await run(2.5);
    await shot('5-dry');
    must(await run(16, 'g.step.id==="pack"'), 'звёзды высохли, пора укладывать');
    await run(3);
    // касание по настоящим гнёздам: внешний круг целиком, затем средний ×4
    const at = s =>
      p.evaluate(s => {
        const T = __hanabi.THREE,
          R = [
            [24, 0.88],
            [16, 0.6],
            [8, 0.32],
            [1, 0],
          ];
        let k = 0;
        while (s >= R[k][0]) s -= R[k++][0];
        const q = (s / R[k][0]) * Math.PI * 2,
          v = new T.Vector3(1.35 + Math.sin(q) * R[k][1] * 0.15, 0.52, -0.04 - Math.cos(q) * R[k][1] * 0.15).project(__hanabi.ctx.camera);
        return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
      }, s);
    await click('Весь круг', '#dock');
    await p.mouse.click(...(await at(3)));
    await click('×4', '#dock');
    await p.locator('#dock .big .chip').nth(1).click();
    for (const s of [24, 25, 26, 27, 40, 41, 48]) await p.mouse.click(...(await at(s)));
    await run(1);
    const filled = await p.evaluate(() => __game.save.draft.slots.filter(v => v >= 0).length);
    must(filled === 49, `шар полон (${filled} из 49)`);
    await shot('6-pack');
    console.log('  мелкие кнопки:', (await small()).join('; ') || 'нет');
    await click('Образцы', '#dock');
    await shot('7-patterns');
    await p.locator('.pat').nth(1).click();
    await run(1);
    await click('Отменить', '#dock');
    await click('Засыпать заряд', '#dock');
    await run(8, 'document.querySelector(".taps")');
    for (let i = 0; i < 8; i++) {
      await p.keyboard.press('Space');
      await run(0.3);
    }
    await shot('8-tap');
    await click('Накрыть', '#dock');
    must(await run(9, 'g.step.id==="paste"&&document.querySelector(".paste")'), 'шар накрыт и на столе оклейки');
    await run(2.5);
    for (let i = 0; i < 40; i++) {
      await p.keyboard.press('Space');
      if (i === 20) {
        await run(0.3);
        await shot('9-paste');
      }
      await run(0.6);
      if (await p.evaluate(() => __hanabi.ctx.entities.ball.state().cover > 0.93)) break;
    }
    const st = await p.evaluate(() => __hanabi.ctx.entities.ball.state());
    must(st.cover > 0.85, `оклеено ${Math.round(st.cover * 100)} %, ровность ${st.even.toFixed(2)}`);
    await click('Дальше', '#dock');
    await run(1);
    await p.locator('#dock input[type=range]').fill('0.5');
    await shot('10-fuse');
    await click('На полку', '#dock');
    must(await run(14, 'g.step.id==="home"&&g.save.shells.length===1'), 'шар на полке');
    await run(4);
    await shot('11-evening');
    console.log('  шар:', JSON.stringify(await p.evaluate(() => ({ n: __game.save.shells[0].name, c: __game.save.shells[0].craft }))));
    await click('К реке', '#spots');
    await run(8);
    await shot('12-window');
    await click('Поджечь', '#dock');
    await run(4.6);
    await shot('13-burst');
    must(await run(14, 'document.querySelector(".verdict")'), 'оценка показана');
    await shot('14-verdict');
    must((await p.evaluate(() => __game.save.done[0])) === 'ward', 'первый заказ исполнен');
  } else {
    // сразу к реке с набором шаров
    await p.evaluate(async () => {
      const g = __game,
        C = (o = {}) => ({ round: 0.95, straight: 0.95, fade: 0.95, fuse: 0.5, ...o }),
        st = (layers, effect, even = 0.95) => ({ id: layers.join() + effect, name: 'п', layers, effect, even }),
        ring = f => [...Array(49).keys()].map(s => f(s < 24 ? 0 : s < 40 ? 1 : s < 48 ? 2 : 3, s < 24 ? s : s < 40 ? s - 24 : s - 40));
      g.save.shells = [
        {
          id: '1',
          name: 'Алый пион',
          stars: [st(['red', 'gold'], 'kiku'), st(['blue'], 'botan'), st(['silver'], 'glitter')],
          slots: ring(r => Math.min(2, r)),
          tail: 'gold',
          craft: C(),
          ribbon: 'red',
        },
        {
          id: '2',
          name: 'Вертушка',
          stars: [st(['green'], 'botan'), st(['violet', 'pink'], 'kiku')],
          slots: ring((r, i) => (r === 3 ? 0 : Math.floor(i / [3, 2, 1, 1][r]) % 2)),
          tail: 'silver',
          craft: C(),
          ribbon: 'green',
        },
        { id: '3', name: 'Золотая ива', stars: [st(['gold'], 'kamuro')], slots: ring(() => 0), tail: 'none', craft: C(), ribbon: 'gold' },
      ];
      g.store();
      __hanabi.ctx.entities.shelf(g.save.shells);
      __hanabi.night(1);
      g.go('show');
    });
    await run(4);
    if (a.part === 'views') {
      for (const v of ['window', 'street', 'hill', 'roofs', 'bridge', 'boat', 'barge']) {
        await p.evaluate(v => {
          __hanabi.ctx.fire.clear();
          return __hanabi.ctx.rig.go(v, { instant: true });
        }, v);
        await p.evaluate(() => {
          document.body.classList.add('quiet');
          document.getElementById('subtitle').classList.remove('on');
        });
        await run(0.4);
        await p.evaluate(
          () => void __hanabi.ctx.fire.launch({ shell: __game.save.shells[0], facing: __hanabi.ctx.camera.position.clone() }),
        );
        await run(4);
        await shot('v-' + v);
        console.log(v, JSON.stringify(await p.evaluate(() => __hanabi.step(1 / 60, 1))));
      }
    } else {
      await click('Большой залп', '#dock');
      for (let i = 0; i < 9; i++) {
        await run(i ? 9 : 14);
        const t = Date.now();
        await shot('fin-' + i);
        const s = await p.evaluate(() => ({ r: __hanabi.step(1 / 60, 1), a: Math.round(__hanabi.ctx.fire.active) }));
        console.log('финал', i, JSON.stringify(s), Date.now() - t, 'мс со снимком');
      }
      must(await run(30, 'document.querySelector(".wall")'), 'праздник окончен, итог показан');
      await shot('fin-end');
    }
  }
} catch (e) {
  errors.push('СБОЙ ' + e.message.slice(0, 700));
} finally {
  await b?.close();
  free();
}
console.log(errors.length ? 'ОШИБКИ:\n' + [...new Set(errors)].join('\n') : 'без ошибок', `(${((Date.now() - t0) / 1000).toFixed(1)} с)`);
process.exitCode = errors.length ? 1 : 0;

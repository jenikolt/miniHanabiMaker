// Общее для съёмки и проверок: очередь на два браузера и страница игры без сервера.
import { openSync, closeSync, rmSync, statSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { html, ROOT } from './bundle.mjs';
/** Занять одно из двух мест; вернуть функцию освобождения. */
export async function slot() {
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
  return () => rmSync(lock, { force: true });
}
export async function attach(p, { js, css }) {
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
}

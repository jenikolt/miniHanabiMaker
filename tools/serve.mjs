// Раздача dist/site: node tools/serve.mjs [порт]
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ROOT } from './bundle.mjs';
const MIME = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css',
  png: 'image/png',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  mp3: 'audio/mpeg',
  glb: 'model/gltf-binary',
  webmanifest: 'application/manifest+json',
};
export function serve(port = 0) {
  const site = path.join(ROOT, 'dist/site');
  return new Promise(ok => {
    const s = http
      .createServer(async (q, r) => {
        let p = decodeURIComponent(q.url.split('?')[0]);
        if (p.endsWith('/')) p += 'index.html';
        const f = path.join(site, p);
        if (!f.startsWith(site)) {
          r.statusCode = 403;
          return r.end();
        }
        try {
          const b = await readFile(f);
          r.setHeader('content-type', MIME[p.split('.').pop()] ?? 'application/octet-stream');
          r.end(b);
        } catch {
          r.statusCode = 404;
          r.end();
        }
      })
      .listen(port, '127.0.0.1', () => ok(s));
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve(+(process.argv[2] ?? 8090));
  console.log(`http://127.0.0.1:${s.address().port}/`);
}

import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const DIR = import.meta.dir;
const REPLAY_CLIP_PATH = resolve(DIR, '../../../poc/poc-b-vision/synthetic_test_clip.mp4');
const HOST = '127.0.0.1';
const PORT = Number(process.env.UVI_WEB_PORT || 4174);

export function createWebShellServer(port = PORT) {
  return Bun.serve({
    hostname: HOST,
    port,
    fetch(req) {
      const url = new URL(req.url);
      if (url.pathname === '/' || url.pathname === '/index.html') {
        return new Response(Bun.file(join(DIR, 'index.html')), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
      if (url.pathname === '/styles.css') {
        return new Response(Bun.file(join(DIR, 'styles.css')), {
          headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
      if (url.pathname === '/studio.js') {
        return new Response(Bun.file(join(DIR, 'studio.js')), {
          headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
      if (url.pathname === '/fixtures/synthetic_test_clip.mp4') {
        if (!existsSync(REPLAY_CLIP_PATH)) {
          return new Response('Synthetic replay fixture not found', { status: 404 });
        }
        return new Response(Bun.file(REPLAY_CLIP_PATH), {
          headers: { 'content-type': 'video/mp4', 'cache-control': 'no-store' },
        });
      }
      return new Response('Not Found', { status: 404 });
    },
  });
}

if (import.meta.main) {
  const srv = createWebShellServer();
  process.stdout.write(`UVI Web Camera Studio listening on http://${HOST}:${srv.port}\n`);
}

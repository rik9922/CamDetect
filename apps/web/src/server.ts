import { join } from 'node:path';

const DIR = import.meta.dir;
const HOST = '127.0.0.1';
const PORT = Number(process.env.UVI_WEB_PORT || 4174);

export function createWebShellServer(port = PORT) {
  return Bun.serve({
    hostname: HOST,
    port,
    fetch(req) {
      const url = new URL(req.url);
      const path = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
      if (path === 'index.html') {
        return new Response(Bun.file(join(DIR, 'index.html')), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
      if (path === 'styles.css') {
        return new Response(Bun.file(join(DIR, 'styles.css')), {
          headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'no-store' },
        });
      }
      return new Response('Not Found', { status: 404 });
    },
  });
}

if (import.meta.main) {
  const srv = createWebShellServer();
  process.stdout.write(`UVI Web Shell listening on http://${HOST}:${srv.port}\n`);
}

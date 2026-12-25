import { join } from 'node:path';

const DIR = import.meta.dir;
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);

export function createCameraPocServer(port = PORT) {
  return Bun.serve({
    hostname: HOST,
    port,
    async fetch(req) {
      const url = new URL(req.url);
      if (url.pathname === '/health') {
        return Response.json({ status: 'ok', bind: HOST, rawVideoSaved: false });
      }
      const target = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
      if (target.includes('..') || !['index.html'].includes(target)) {
        return new Response('Not Found', { status: 404 });
      }
      const file = Bun.file(join(DIR, target));
      return new Response(file, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    },
  });
}

if (import.meta.main) {
  const srv = createCameraPocServer();
  console.log(`POC A Camera server listening on http://${HOST}:${srv.port} (loopback only, no footage stored)`);
}

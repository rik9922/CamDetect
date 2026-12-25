import { describe, expect, test } from 'bun:test';
import { createWebShellServer } from './server';

describe('@uvi/web (P02 shell)', () => {
  test('serves light-first Studio shell HTML and CSS with zero fake LIVE state', async () => {
    const srv = createWebShellServer(0);
    try {
      const html = await fetch(`http://127.0.0.1:${srv.port}/`).then((r) => r.text());
      expect(html).toContain('Raw Video Not Saved by Default');
      expect(html).toContain('Runtime Offline');
      expect(html).not.toMatch(/>\s*LIVE\s*</);

      const css = await fetch(`http://127.0.0.1:${srv.port}/styles.css`);
      expect(css.status).toBe(200);
      expect(await css.text()).toContain('#147D73');

      const missing = await fetch(`http://127.0.0.1:${srv.port}/../server.ts`);
      expect(missing.status).toBe(404);
    } finally {
      srv.stop(true);
    }
  });
});

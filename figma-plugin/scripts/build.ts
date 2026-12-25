import { mkdir, copyFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const DIST = join(ROOT, 'dist');

async function main(): Promise<void> {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  const result = await Bun.build({
    entrypoints: [join(ROOT, 'src/plugin/main.ts')],
    outdir: DIST,
    naming: 'code.js',
    target: 'browser',
    format: 'iife',
    minify: false,
    sourcemap: 'none',
  });

  if (!result.success) {
    console.error('Build failed:');
    for (const log of result.logs) {
      console.error(log);
    }
    process.exit(1);
  }

  await copyFile(join(ROOT, 'src/ui/ui.html'), join(DIST, 'ui.html'));

  const codeStat = await Bun.file(join(DIST, 'code.js')).stat();
  const uiStat = await Bun.file(join(DIST, 'ui.html')).stat();

  console.log(
    `Built dist/code.js (${(codeStat.size / 1024).toFixed(1)} KB) and dist/ui.html (${(uiStat.size / 1024).toFixed(1)} KB)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

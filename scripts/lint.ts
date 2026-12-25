import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const failures: string[] = [];

function walkFiles(dir: string, exts: string[], out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === '.venv' || entry === 'dist') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, exts, out);
    else if (exts.some((ext) => full.endsWith(ext))) out.push(full);
  }
  return out;
}

// 1. Check relative Markdown links across root & docs/
const mdFiles = [
  ...readdirSync(ROOT).filter((f) => f.endsWith('.md')).map((f) => join(ROOT, f)),
  ...walkFiles(join(ROOT, 'docs'), ['.md']),
];
for (const file of mdFiles) {
  const txt = readFileSync(file, 'utf8');
  for (const match of txt.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
    const tgt = match[1]!;
    if (/^(https?:|file:|mailto:)/.test(tgt)) continue;
    const resolved = resolve(dirname(file), tgt);
    if (!existsSync(resolved)) {
      failures.push(`Broken MD link in ${file.slice(ROOT.length + 1)} -> ${tgt}`);
    }
  }
}

// 2. Forbid ad-hoc console.log in apps/local-runtime/src (must use structured logger)
const runtimeSrc = walkFiles(join(ROOT, 'apps/local-runtime/src'), ['.ts']).filter((f) => !f.endsWith('.test.ts'));
for (const file of runtimeSrc) {
  const txt = readFileSync(file, 'utf8');
  if (/\bconsole\.log\s*\(/.test(txt)) {
    failures.push(`Disallowed console.log in ${file.slice(ROOT.length + 1)} (use createLogger)`);
  }
}

// 3. Forbid default 0.0.0.0 binds across apps/ and packages/
const codeFiles = [
  ...walkFiles(join(ROOT, 'apps'), ['.ts', '.js', '.html']),
  ...walkFiles(join(ROOT, 'packages'), ['.ts', '.js']),
].filter((f) => !f.endsWith('.test.ts'));

const prohibitedCopy = [
  /smiling face detected/i,
  /great energy in the room/i,
  /prank mode/i,
  /welcome back,\s*ritik/i,
  /100%\s*(accuracy|accurate|uptime)/i,
];

for (const file of codeFiles) {
  const txt = readFileSync(file, 'utf8');
  if (/hostname\s*:\s*['"]0\.0\.0\.0['"]/.test(txt) || /host\s*[:=]\s*['"]0\.0\.0\.0['"]/.test(txt)) {
    failures.push(`Disallowed 0.0.0.0 bind in ${file.slice(ROOT.length + 1)}`);
  }
  for (const re of prohibitedCopy) {
    if (re.test(txt)) {
      failures.push(`Prohibited copy ${re} found in ${file.slice(ROOT.length + 1)}`);
    }
  }
}

if (failures.length > 0) {
  console.error('Lint failed:');
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}

console.log(`Lint PASS (${mdFiles.length} markdown files, ${codeFiles.length} app/package source files checked).`);

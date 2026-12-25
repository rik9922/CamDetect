import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const DIR = import.meta.dir;
const FRAME_PATH = join(DIR, 'sample_frame.png');
const OUT_PATH = join(DIR, 'results.json');
const OLLAMA_BASE = 'http://127.0.0.1:11434';

async function main() {
  const frameExists = existsSync(FRAME_PATH);
  const frameSha256 = frameExists
    ? createHash('sha256').update(readFileSync(FRAME_PATH)).digest('hex')
    : null;

  const result: Record<string, any> = {
    poc: 'POC-C-Local-AI',
    timestamp_utc: new Date().toISOString(),
    endpoint: OLLAMA_BASE,
    loopback_only: true,
    frame_exists: frameExists,
    frame_sha256: frameSha256,
    ollama_reachable: false,
    installed_models: [],
    status: 'BLOCKED_OLLAMA_UNAVAILABLE',
    benchmark: null,
    unblock_hint: 'Run `ollama serve` locally, pull an approved quantized VLM (after licence check), then re-run this script.',
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      result.status = 'BLOCKED_OLLAMA_HTTP_ERROR';
      result.http_status = res.status;
    } else {
      const data = (await res.json()) as { models?: Array<{ name: string; size?: number }> };
      result.ollama_reachable = true;
      result.installed_models = (data.models ?? []).map((m) => ({ name: m.name, size_bytes: m.size ?? null }));
      const vlm = result.installed_models.find((m: any) => /vl|vision|llava|minicpm|moondream/i.test(m.name));
      if (!vlm) {
        result.status = 'BLOCKED_NO_VLM_MODEL_INSTALLED';
      } else {
        result.status = 'READY_FOR_VLM_BENCHMARK';
        result.candidate_model = vlm.name;
      }
    }
  } catch (err: any) {
    result.error = `${err?.name ?? 'Error'}: ${err?.message ?? String(err)}`;
  }

  writeFileSync(OUT_PATH, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
}

main();

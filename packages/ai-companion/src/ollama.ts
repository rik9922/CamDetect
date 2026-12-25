import type { AiCompanionStatus, AiEvidenceContext, GroundedCommentary } from '@uvi/contracts';

export const DEFAULT_OLLAMA_ENDPOINT = 'http://127.0.0.1:11434';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export function assertLoopbackUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid Ollama endpoint URL "${rawUrl}"`);
  }
  if (parsed.protocol !== 'http:') {
    throw new Error(`Ollama endpoint must use loopback http:// (got "${parsed.protocol}")`);
  }
  if (!LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(
      `Refusing non-loopback AI endpoint "${parsed.hostname}". UVI AI Companion is strictly local-only (AI-001 / SEC-002).`
    );
  }
  return parsed;
}

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface OllamaClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: FetchLike;
  preferredModel?: string;
}

export class OllamaLoopbackClient {
  public readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: FetchLike;
  private readonly preferredModel?: string;

  constructor(opts: OllamaClientOptions = {}) {
    const parsed = assertLoopbackUrl(opts.baseUrl ?? DEFAULT_OLLAMA_ENDPOINT);
    this.baseUrl = parsed.origin;
    this.timeoutMs = opts.timeoutMs ?? 1500;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.preferredModel = opts.preferredModel;
  }

  async checkStatus(): Promise<AiCompanionStatus> {
    const checkedAtUtc = new Date().toISOString();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!res.ok) {
        return {
          loopbackOnly: true,
          endpoint: this.baseUrl,
          vlmReachable: false,
          vlmStatus: 'OLLAMA_UNAVAILABLE',
          installedModels: [],
          groundingMode: 'evidence-only',
          checkedAtUtc,
        };
      }
      const data = (await res.json()) as { models?: Array<{ name?: string }> };
      const installedModels = Array.isArray(data.models)
        ? data.models.map((m) => (typeof m?.name === 'string' ? m.name : '')).filter(Boolean)
        : [];
      const hasModel = installedModels.length > 0;
      return {
        loopbackOnly: true,
        endpoint: this.baseUrl,
        vlmReachable: true,
        vlmStatus: hasModel ? 'READY' : 'NO_LOCAL_MODEL',
        installedModels,
        groundingMode: hasModel ? 'ollama-vlm' : 'evidence-only',
        checkedAtUtc,
      };
    } catch {
      return {
        loopbackOnly: true,
        endpoint: this.baseUrl,
        vlmReachable: false,
        vlmStatus: 'OLLAMA_UNAVAILABLE',
        installedModels: [],
        groundingMode: 'evidence-only',
        checkedAtUtc,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  pickModel(installedModels: string[]): string | null {
    if (installedModels.length === 0) return null;
    if (this.preferredModel && installedModels.includes(this.preferredModel)) {
      return this.preferredModel;
    }
    const vlm = installedModels.find((name) => /vl|vision|llava|minicpm|moondream/i.test(name));
    return vlm ?? installedModels[0] ?? null;
  }

  async generateGrounded(
    question: string,
    context: AiEvidenceContext,
    modelId: string,
    nowUtc = new Date().toISOString()
  ): Promise<GroundedCommentary> {
    const prompt = [
      'You are the Universal Visual Intelligence (UVI) local evidence-grounded assistant.',
      'Rules: Answer ONLY using the provided JSON evidence. Never invent event IDs, track IDs, names, identities, emotions, moods, intents, demographics, or medical diagnoses.',
      'If evidence is insufficient or the question asks for prohibited inferences, set abstained=true.',
      'Return JSON with keys: abstained (boolean), observedFacts (string[]), evidenceRefs (string[]), uncertainty (string).',
      `Question: ${JSON.stringify(question)}`,
      `Evidence JSON: ${JSON.stringify(context)}`,
    ].join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(this.timeoutMs, 10_000));
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: modelId,
          prompt,
          stream: false,
          format: 'json',
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Ollama generate HTTP ${res.status}`);
      }
      const data = (await res.json()) as { response?: string };
      const parsed = JSON.parse(String(data.response ?? '{}')) as Record<string, unknown>;
      return {
        isAiInterpretation: true,
        abstained: Boolean(parsed.abstained),
        observedFacts: Array.isArray(parsed.observedFacts)
          ? parsed.observedFacts.filter((x): x is string => typeof x === 'string')
          : [],
        evidenceRefs: Array.isArray(parsed.evidenceRefs)
          ? parsed.evidenceRefs.filter((x): x is string => typeof x === 'string')
          : [],
        uncertainty:
          typeof parsed.uncertainty === 'string' && parsed.uncertainty.trim().length > 0
            ? parsed.uncertainty.trim()
            : 'Generated locally from structured evidence; identity, emotion, and intent cannot be inferred.',
        modelId,
        generatedAtUtc: nowUtc,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

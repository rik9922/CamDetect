import type {
  AiCompanionResponse,
  AiCompanionStatus,
  AiEvidenceContext,
  AiVlmStatus,
} from '@uvi/contracts';
import {
  answerFromEvidenceOnly,
  enforceGroundingGuard,
  isProhibitedQuestion,
  SUGGESTED_AI_PROMPTS,
} from './grounding';
import {
  assertLoopbackUrl,
  DEFAULT_OLLAMA_ENDPOINT,
  OllamaLoopbackClient,
  type OllamaClientOptions,
} from './ollama';

export {
  answerFromEvidenceOnly,
  assertLoopbackUrl,
  DEFAULT_OLLAMA_ENDPOINT,
  enforceGroundingGuard,
  isProhibitedQuestion,
  OllamaLoopbackClient,
  SUGGESTED_AI_PROMPTS,
};
export type { OllamaClientOptions };

export class LocalAiCompanion {
  public readonly ollama: OllamaLoopbackClient;

  constructor(opts: OllamaClientOptions | OllamaLoopbackClient = {}) {
    this.ollama = opts instanceof OllamaLoopbackClient ? opts : new OllamaLoopbackClient(opts);
  }

  async getStatus(): Promise<AiCompanionStatus> {
    return this.ollama.checkStatus();
  }

  async ask(
    question: string,
    context: AiEvidenceContext,
    opts: { preferVlm?: boolean; nowUtc?: string } = {}
  ): Promise<AiCompanionResponse> {
    const cleanQuestion = question.trim();
    const nowUtc = opts.nowUtc ?? new Date().toISOString();
    const validRefIds = new Set<string>([
      ...context.confirmedEvents.map((e) => e.id),
      ...context.activeTracks.map((t) => t.trackId),
    ]);

    const policy = isProhibitedQuestion(cleanQuestion);
    const hasEvidence = context.confirmedEvents.length > 0 || context.activeTracks.length > 0;

    if (policy.prohibited || !hasEvidence) {
      const commentary = answerFromEvidenceOnly(cleanQuestion, context, nowUtc);
      return {
        question: cleanQuestion,
        commentary,
        vlmUsed: false,
        vlmStatus: 'OLLAMA_UNAVAILABLE',
        referencedEvents: [],
      };
    }

    let vlmStatus: AiVlmStatus = 'OLLAMA_UNAVAILABLE';
    if (opts.preferVlm !== false) {
      const st = await this.ollama.checkStatus();
      vlmStatus = st.vlmStatus;
      if (st.vlmStatus === 'READY') {
        const modelId = this.ollama.pickModel(st.installedModels);
        if (modelId) {
          try {
            const raw = await this.ollama.generateGrounded(cleanQuestion, context, modelId, nowUtc);
            const guarded = enforceGroundingGuard(raw, validRefIds);
            const refSet = new Set(guarded.evidenceRefs);
            return {
              question: cleanQuestion,
              commentary: guarded,
              vlmUsed: true,
              vlmStatus,
              referencedEvents: context.confirmedEvents.filter((e) => refSet.has(e.id)),
            };
          } catch {
            // Fall through cleanly to deterministic evidence-only grounding
          }
        }
      }
    }

    const commentary = answerFromEvidenceOnly(cleanQuestion, context, nowUtc);
    const refSet = new Set(commentary.evidenceRefs);
    return {
      question: cleanQuestion,
      commentary,
      vlmUsed: false,
      vlmStatus,
      referencedEvents: context.confirmedEvents.filter((e) => refSet.has(e.id)),
    };
  }
}

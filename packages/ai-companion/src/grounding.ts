import {
  validateGroundedCommentary,
  type AiEvidenceContext,
  type GroundedCommentary,
} from '@uvi/contracts';
import { containsProhibitedClaim } from '@uvi/event-engine';

export const SUGGESTED_AI_PROMPTS: readonly string[] = [
  'What is visible in the current camera?',
  'How many people are currently detected?',
  'Describe the last confirmed event.',
  'What gestures were detected?',
  'Summarise recent activity.',
];

const PROHIBITED_QUESTION_PATTERNS: ReadonlyArray<{ re: RegExp; reason: string }> = [
  {
    re: /\b(who is|identify|identity|recognize|face match|what is (his|her|their) name|person's name)\b/i,
    reason: 'UVI does not perform facial identity recognition or identify individuals.',
  },
  {
    re: /\b(emotion|mood|feeling|feelings|happy|sad|angry|smiling|afraid|fearful|upset|excited)\b/i,
    reason: 'UVI does not infer emotions, feelings, or moods from camera observations.',
  },
  {
    re: /\b(intent|intention|honest|dishonest|lying|suspicious|criminal|stealing|dangerous personality|personality)\b/i,
    reason: 'UVI does not infer user intent, honesty, personality, or criminality.',
  },
  {
    re: /\b(how old|what age|gender|ethnicity|race|nationality|demographic)\b/i,
    reason: 'UVI does not estimate age, gender, ethnicity, or other demographics.',
  },
  {
    re: /\b(diagnos|medical|sick|illness|injury|fall safety guarantee|guaranteed safe)\b/i,
    reason: 'UVI does not provide medical diagnoses or safety guarantees.',
  },
];

export function isProhibitedQuestion(question: string): { prohibited: boolean; reason: string | null } {
  const q = String(question ?? '');
  for (const rule of PROHIBITED_QUESTION_PATTERNS) {
    if (rule.re.test(q)) {
      return { prohibited: true, reason: rule.reason };
    }
  }
  return { prohibited: false, reason: null };
}

export function enforceGroundingGuard(
  candidate: GroundedCommentary,
  validRefIds: ReadonlySet<string>
): GroundedCommentary {
  const safeUncertainty =
    typeof candidate.uncertainty === 'string' && candidate.uncertainty.trim().length > 0
      ? candidate.uncertainty.trim()
      : 'AI interpretation is limited to cited local evidence; identity, emotion, and intent cannot be inferred.';

  const filteredRefs = candidate.evidenceRefs
    .map((r) => String(r).trim())
    .filter((r) => r.length > 0 && validRefIds.has(r));
  const uniqueRefs = [...new Set(filteredRefs)];

  const filteredFacts = candidate.observedFacts
    .map((f) => String(f).trim())
    .filter((f) => f.length > 0 && !containsProhibitedClaim(f));

  const mustAbstain = candidate.abstained || uniqueRefs.length === 0 || filteredFacts.length === 0;
  const out: GroundedCommentary = mustAbstain
    ? {
        isAiInterpretation: true,
        abstained: true,
        observedFacts: [],
        evidenceRefs: [],
        uncertainty:
          candidate.abstained
            ? safeUncertainty
            : 'Abstained: insufficient verified local evidence references or prohibited claim removed by grounding guard.',
        modelId: candidate.modelId,
        generatedAtUtc: candidate.generatedAtUtc,
      }
    : {
        isAiInterpretation: true,
        abstained: false,
        observedFacts: filteredFacts,
        evidenceRefs: uniqueRefs,
        uncertainty: safeUncertainty,
        modelId: candidate.modelId,
        generatedAtUtc: candidate.generatedAtUtc,
      };

  const check = validateGroundedCommentary(out);
  if (!check.ok) {
    throw new Error(`GroundedCommentary invariant failed: ${check.errors.join('; ')}`);
  }
  return out;
}

export function answerFromEvidenceOnly(
  question: string,
  context: AiEvidenceContext,
  nowUtc = new Date().toISOString()
): GroundedCommentary {
  const policy = isProhibitedQuestion(question);
  if (policy.prohibited) {
    return {
      isAiInterpretation: true,
      abstained: true,
      observedFacts: [],
      evidenceRefs: [],
      uncertainty: `Abstained under UVI privacy policy: ${policy.reason}`,
      modelId: 'local-evidence-grounding-v1',
      generatedAtUtc: nowUtc,
    };
  }

  const events = context.confirmedEvents;
  const tracks = context.activeTracks;
  const validRefIds = new Set<string>([
    ...events.map((e) => e.id),
    ...tracks.map((t) => t.trackId),
  ]);

  if (events.length === 0 && tracks.length === 0) {
    return {
      isAiInterpretation: true,
      abstained: true,
      observedFacts: [],
      evidenceRefs: [],
      uncertainty:
        'No confirmed events or active observations are available in the requested scope to answer this question.',
      modelId: 'local-evidence-grounding-v1',
      generatedAtUtc: nowUtc,
    };
  }

  const q = question.toLowerCase();
  const observedFacts: string[] = [];
  const evidenceRefs: string[] = [];

  if (/\b(how many|count|people|person|currently)\b/.test(q) && tracks.length > 0) {
    const personTracks = tracks.filter((t) => t.entityClass.toLowerCase() === 'person');
    const labels = personTracks.map((t) => t.tempLabel).join(', ');
    observedFacts.push(
      personTracks.length > 0
        ? `${personTracks.length} temporary anonymous person track(s) active (${labels}).`
        : '0 temporary person tracks are currently active.'
    );
    for (const t of personTracks.length > 0 ? personTracks : tracks) {
      evidenceRefs.push(t.trackId);
    }
  } else if (/\bgesture|hand|finger|palm\b/.test(q)) {
    const gestureEvents = events.filter(
      (e) => e.category.toLowerCase() === 'gesture' || e.eventType.toLowerCase().includes('gesture')
    );
    if (gestureEvents.length > 0) {
      for (const e of gestureEvents.slice(0, 5)) {
        observedFacts.push(`${e.summary} (${e.startedAtUtc.slice(11, 19)} UTC).`);
        evidenceRefs.push(e.id);
      }
    } else {
      return {
        isAiInterpretation: true,
        abstained: true,
        observedFacts: [],
        evidenceRefs: [],
        uncertainty: 'No confirmed gesture events exist in the requested scope.',
        modelId: 'local-evidence-grounding-v1',
        generatedAtUtc: nowUtc,
      };
    }
  } else if (/\blast|latest|recent|most recent\b/.test(q) && /\bevent\b/.test(q) && events.length > 0) {
    const last = events[0]!;
    observedFacts.push(
      `Latest confirmed event: ${last.summary} (${last.category}, ${last.startedAtUtc.slice(11, 19)} UTC${
        last.frameRange ? `, frames ${last.frameRange}` : ''
      }).`
    );
    evidenceRefs.push(last.id);
  } else if (/\bzone|motion|moving|entered|exited\b/.test(q)) {
    const motionEvents = events.filter(
      (e) =>
        e.category.toLowerCase() === 'motion' ||
        e.eventType.toLowerCase().includes('zone') ||
        e.eventType.toLowerCase().includes('motion')
    );
    if (motionEvents.length > 0) {
      for (const e of motionEvents.slice(0, 5)) {
        observedFacts.push(`${e.summary} (${e.startedAtUtc.slice(11, 19)} UTC).`);
        evidenceRefs.push(e.id);
      }
    } else {
      return {
        isAiInterpretation: true,
        abstained: true,
        observedFacts: [],
        evidenceRefs: [],
        uncertainty: 'No confirmed motion or zone events exist in the requested scope.',
        modelId: 'local-evidence-grounding-v1',
        generatedAtUtc: nowUtc,
      };
    }
  } else {
    if (tracks.length > 0) {
      observedFacts.push(
        `Active anonymous track(s): ${tracks.map((t) => `${t.tempLabel} (${t.entityClass})`).join(', ')}.`
      );
      for (const t of tracks.slice(0, 5)) evidenceRefs.push(t.trackId);
    }
    if (events.length > 0) {
      observedFacts.push(`${events.length} confirmed event(s) in scope.`);
      for (const e of events.slice(0, 5)) {
        observedFacts.push(`${e.summary} (${e.category}, ${e.startedAtUtc.slice(11, 19)} UTC).`);
        evidenceRefs.push(e.id);
      }
    }
  }

  return enforceGroundingGuard(
    {
      isAiInterpretation: true,
      abstained: false,
      observedFacts,
      evidenceRefs,
      uncertainty:
        'Evidence-only local summary (no local VLM connected). Cannot infer identity, emotions, intent, or events outside confirmed records.',
      modelId: 'local-evidence-grounding-v1',
      generatedAtUtc: nowUtc,
    },
    validRefIds
  );
}

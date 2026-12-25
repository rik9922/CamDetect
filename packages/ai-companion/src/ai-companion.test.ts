import { describe, expect, test } from 'bun:test';
import { validateGroundedCommentary, type AiEvidenceContext } from '@uvi/contracts';
import {
  assertLoopbackUrl,
  enforceGroundingGuard,
  LocalAiCompanion,
  OllamaLoopbackClient,
} from './index';

const SAMPLE_CONTEXT: AiEvidenceContext = {
  sessionId: 'sess-1',
  confirmedEvents: [
    {
      id: 'evt_1001',
      eventType: 'gesture.open_palm',
      category: 'gesture',
      summary: 'Open palm gesture observed',
      startedAtUtc: '2026-12-25T11:30:00.000Z',
      confirmedAtUtc: '2026-12-25T11:30:01.000Z',
      frameRange: '1..3',
    },
    {
      id: 'evt_1002',
      eventType: 'zone.entered',
      category: 'motion',
      summary: 'Person 01 entered Entry Zone',
      startedAtUtc: '2026-12-25T11:29:40.000Z',
      confirmedAtUtc: '2026-12-25T11:29:42.000Z',
      frameRange: '20..24',
    },
  ],
  activeTracks: [
    { trackId: 'trk_01', tempLabel: 'Person 01', entityClass: 'person', lastFrameId: 24 },
  ],
};

describe('@uvi/ai-companion (AI-001 / AI-002 / AI-003)', () => {
  test('enforces loopback-only Ollama endpoints and rejects cloud/LAN hosts (AI-001)', () => {
    expect(assertLoopbackUrl('http://127.0.0.1:11434').hostname).toBe('127.0.0.1');
    expect(assertLoopbackUrl('http://localhost:11434').hostname).toBe('localhost');
    expect(assertLoopbackUrl('http://[::1]:11434').hostname).toBe('[::1]');

    expect(() => assertLoopbackUrl('https://api.openai.com')).toThrow(/http:\/\//);
    expect(() => assertLoopbackUrl('http://api.openai.com:11434')).toThrow(/non-loopback/);
    expect(() => assertLoopbackUrl('http://192.168.1.50:11434')).toThrow(/non-loopback/);
  });

  test('abstains on prohibited questions (identity, emotion, intent, demographics, medical)', async () => {
    const companion = new LocalAiCompanion();
    for (const q of [
      'Who is this person?',
      'Is the person smiling and happy?',
      'Does the person look suspicious?',
      'What age and gender is the person?',
      'Can you give a medical diagnosis of this posture?',
    ]) {
      const res = await companion.ask(q, SAMPLE_CONTEXT);
      expect(res.commentary.isAiInterpretation).toBe(true);
      expect(res.commentary.abstained).toBe(true);
      expect(res.commentary.observedFacts).toEqual([]);
      expect(res.commentary.evidenceRefs).toEqual([]);
      expect(validateGroundedCommentary(res.commentary).ok).toBe(true);
    }
  });

  test('abstains honestly when zero confirmed events or tracks exist', async () => {
    const companion = new LocalAiCompanion();
    const res = await companion.ask('What happened recently?', {
      confirmedEvents: [],
      activeTracks: [],
    });
    expect(res.commentary.abstained).toBe(true);
    expect(res.vlmUsed).toBe(false);
    expect(validateGroundedCommentary(res.commentary).ok).toBe(true);
  });

  test('answers deterministically from evidence only with real evt/trk citations', async () => {
    const companion = new LocalAiCompanion({
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });

    const people = await companion.ask('How many people are currently detected?', SAMPLE_CONTEXT);
    expect(people.vlmUsed).toBe(false);
    expect(people.commentary.abstained).toBe(false);
    expect(people.commentary.evidenceRefs).toContain('trk_01');
    expect(people.commentary.observedFacts[0]).toContain('Person 01');

    const gesture = await companion.ask('What gestures were detected?', SAMPLE_CONTEXT);
    expect(gesture.commentary.evidenceRefs).toEqual(['evt_1001']);
    expect(gesture.referencedEvents.map((e) => e.id)).toEqual(['evt_1001']);

    const last = await companion.ask('Describe the last confirmed event.', SAMPLE_CONTEXT);
    expect(last.commentary.evidenceRefs).toEqual(['evt_1001']);
    expect(last.commentary.observedFacts[0]).toContain('frames 1..3');
  });

  test('accepts grounded Ollama VLM response and neutralizes hallucinations (AI-003)', async () => {
    // 1. Valid grounded VLM response
    const validClient = new OllamaLoopbackClient({
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith('/api/tags')) {
          return Response.json({ models: [{ name: 'llava-phi3:latest' }] });
        }
        return Response.json({
          response: JSON.stringify({
            abstained: false,
            observedFacts: ['One open palm gesture was confirmed in frames 1..3.'],
            evidenceRefs: ['evt_1001'],
            uncertainty: 'Identity and intent are unknown.',
          }),
        });
      },
    });
    const okCompanion = new LocalAiCompanion(validClient);
    const okRes = await okCompanion.ask('What happened?', SAMPLE_CONTEXT);
    expect(okRes.vlmUsed).toBe(true);
    expect(okRes.vlmStatus).toBe('READY');
    expect(okRes.commentary.evidenceRefs).toEqual(['evt_1001']);

    // 2. Hallucinating VLM citing fake event ID & prohibited emotion claim
    const guarded = enforceGroundingGuard(
      {
        isAiInterpretation: true,
        abstained: false,
        observedFacts: ['Person is smiling happily!'],
        evidenceRefs: ['evt_fake_999'],
        uncertainty: 'None',
        modelId: 'mock-vlm',
        generatedAtUtc: new Date().toISOString(),
      },
      new Set(['evt_1001'])
    );
    expect(guarded.abstained).toBe(true);
    expect(guarded.observedFacts).toEqual([]);
    expect(guarded.evidenceRefs).toEqual([]);
    expect(validateGroundedCommentary(guarded).ok).toBe(true);
  });
});

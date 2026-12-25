import { describe, expect, test } from 'bun:test';
import {
  CONTRACT_VERSION,
  isValidEventTransition,
  validateAutomationRule,
  validateAutomationRuleCreate,
  validateFrameMetadata,
  validateHeatmapRequest,
  validatePrivacyPolicyUpdate,
  validateRtspRegistration,
  validateSelectiveDeleteRequest,
  validateGroundedCommentary,
  validateHandLandmarks,
  validateModelManifest,
  validatePoseKeypoints,
  validateTemporaryTrack,
  validateTrajectoryPoint,
  validateWsEnvelope,
  validateZonePolygon,
  validateEvidenceReference,
  validateAiQuestionRequest,
} from './index';

describe('@uvi/contracts v1.0.0', () => {
  test('allows clean metadata WS envelope and rejects embedded frames/images (FRM-004)', () => {
    expect(
      validateWsEnvelope({
        contractVersion: CONTRACT_VERSION,
        type: 'event.updated',
        correlationId: 'corr-1',
        sentAtUtc: new Date().toISOString(),
        payload: { eventId: 'evt-1', frameId: 42 },
      }).ok
    ).toBe(true);

    const withKey = validateWsEnvelope({
      contractVersion: CONTRACT_VERSION,
      type: 'event.updated',
      correlationId: 'corr-2',
      sentAtUtc: new Date().toISOString(),
      payload: { nested: { imageBase64: 'AAAA' } },
    });
    expect(withKey.ok).toBe(false);

    const withDataUrl = validateWsEnvelope({
      contractVersion: CONTRACT_VERSION,
      type: 'event.updated',
      correlationId: 'corr-3',
      sentAtUtc: new Date().toISOString(),
      payload: { url: 'data:image/png;base64,iVBORw0KGgo=' },
    });
    expect(withDataUrl.ok).toBe(false);
  });

  test('enforces strict event lifecycle transitions (EVT-001)', () => {
    expect(isValidEventTransition('DETECTED', 'OBSERVING')).toBe(true);
    expect(isValidEventTransition('DETECTED', 'CONFIRMED')).toBe(false); // must pass OBSERVING
    expect(isValidEventTransition('OBSERVING', 'CONFIRMED')).toBe(true);
    expect(isValidEventTransition('CONFIRMED', 'RESOLVED')).toBe(true);
    expect(isValidEventTransition('EXPIRED', 'CONFIRMED')).toBe(false);
  });

  test('enforces anonymous session-scoped TemporaryTrack (TRK-001)', () => {
    expect(
      validateTemporaryTrack({
        trackId: 't-1',
        sessionId: 's-1',
        tempLabel: 'Person 01',
        entityClass: 'person',
        firstFrameId: 1,
        lastFrameId: 10,
        expiresOnSessionEnd: true,
      }).ok
    ).toBe(true);

    expect(
      validateTemporaryTrack({
        tempLabel: 'Person 01',
        expiresOnSessionEnd: true,
        faceEmbedding: [0.1, 0.2],
      }).ok
    ).toBe(false);

    expect(
      validateTemporaryTrack({
        tempLabel: 'Ritik',
        expiresOnSessionEnd: true,
      }).ok
    ).toBe(false);
  });

  test('requires valid SHA-256 and separate code/weight licences in ModelManifest (SEC-004)', () => {
    expect(
      validateModelManifest({
        expectedSha256: 'a'.repeat(64),
        codeLicense: 'Apache-2.0',
        weightLicense: 'Apache-2.0',
      }).ok
    ).toBe(true);

    expect(
      validateModelManifest({
        expectedSha256: 'not-a-hash',
        codeLicense: 'Apache-2.0',
        weightLicense: '',
      }).ok
    ).toBe(false);
  });

  test('restricts automation actions to safe local allowlist (AUT-001)', () => {
    expect(validateAutomationRule({ actionType: 'VISUAL_HIGHLIGHT', cooldownMs: 1000 }).ok).toBe(true);
    expect(validateAutomationRule({ actionType: 'SHELL_EXEC', cooldownMs: 1000 }).ok).toBe(false);
    expect(validateAutomationRule({ actionType: 'HTTP_WEBHOOK', cooldownMs: 1000 }).ok).toBe(false);
    expect(validateAutomationRule({ actionType: 'LOCAL_CHIME', cooldownMs: 50 }).ok).toBe(false);
  });

  test('enforces grounded AI commentary structure & uncertainty (AI-002)', () => {
    expect(
      validateGroundedCommentary({
        isAiInterpretation: true,
        abstained: false,
        observedFacts: ['One anonymous track (Person 01) visible.'],
        evidenceRefs: ['evt-1024'],
        uncertainty: 'Identity and intent cannot be inferred.',
      }).ok
    ).toBe(true);

    expect(
      validateGroundedCommentary({
        isAiInterpretation: true,
        abstained: false,
        observedFacts: ['Something happened'],
        evidenceRefs: [],
        uncertainty: 'Unknown',
      }).ok
    ).toBe(false);
  });

  test('validates FrameMetadata strictly and rejects embedded raw media (FRM-003/FRM-004)', () => {
    expect(
      validateFrameMetadata({
        sessionId: 'sess-1',
        sourceId: 'cam-1',
        frameId: 1,
        width: 1280,
        height: 720,
        capturedAtUtc: '2026-12-25T11:00:00.000Z',
        monotonicMs: 12.5,
      }).ok
    ).toBe(true);

    expect(
      validateFrameMetadata({
        sessionId: 'sess-1',
        sourceId: 'cam-1',
        frameId: 0,
        width: 1280,
        height: 720,
        capturedAtUtc: 'bad-date',
        monotonicMs: -1,
      }).ok
    ).toBe(false);

    expect(
      validateFrameMetadata({
        sessionId: 'sess-1',
        sourceId: 'cam-1',
        frameId: 2,
        width: 640,
        height: 480,
        capturedAtUtc: '2026-12-25T11:00:00.000Z',
        monotonicMs: 25,
        rawFrame: 'AAAA',
      }).ok
    ).toBe(false);
  });

  test('validates normalized TrajectoryPoint (TRK-002)', () => {
    expect(
      validateTrajectoryPoint({ frameId: 5, x: 0.42, y: 0.68, monotonicMs: 120.5 }).ok
    ).toBe(true);
    expect(
      validateTrajectoryPoint({ frameId: 0, x: 1.2, y: -0.1, monotonicMs: -5 }).ok
    ).toBe(false);
  });

  test('validates 21-point HandLandmarks and rejects raw media (DET-002/FRM-004)', () => {
    const okPts = Array.from({ length: 21 }, (_, i) => ({ x: 0.2 + i * 0.01, y: 0.5, z: 0 }));
    expect(validateHandLandmarks({ handedness: 'Right', landmarks: okPts }).ok).toBe(true);
    expect(validateHandLandmarks({ handedness: 'Right', landmarks: okPts.slice(0, 10) }).ok).toBe(false);
    expect(validateHandLandmarks({ handedness: 'Center', landmarks: okPts }).ok).toBe(false);
    expect(
      validateHandLandmarks({ handedness: 'Left', landmarks: okPts, imageBase64: 'AAAA' }).ok
    ).toBe(false);
    const oob = [...okPts];
    oob[0] = { x: 1.5, y: 0.5, z: 0 };
    expect(validateHandLandmarks({ handedness: 'Left', landmarks: oob }).ok).toBe(false);
  });

  test('validates PoseKeypoints bounds and rejects raw media (DET-003/FRM-004)', () => {
    const okPose = {
      keypoints: [
        { name: 'left_shoulder', x: 0.4, y: 0.3, visibility: 0.9 },
        { name: 'left_hip', x: 0.42, y: 0.55, visibility: 0.85 },
      ],
    };
    expect(validatePoseKeypoints(okPose).ok).toBe(true);
    expect(validatePoseKeypoints({ keypoints: [] }).ok).toBe(false);
    expect(
      validatePoseKeypoints({
        keypoints: [{ name: 'left_hip', x: 0.5, y: 0.5, visibility: 1.4 }],
      }).ok
    ).toBe(false);
    expect(
      validatePoseKeypoints({ ...okPose, rawFrame: 'AAAA' }).ok
    ).toBe(false);
  });

  test('validates ZonePolygon bounds and rejects raw media (MOT-001/FRM-004)', () => {
    const okZone = {
      id: 'zone-a',
      sourceId: 'replay-synthetic',
      name: 'Entry Zone',
      polygon: [
        { x: 0.1, y: 0.1 },
        { x: 0.5, y: 0.1 },
        { x: 0.5, y: 0.5 },
        { x: 0.1, y: 0.5 },
      ],
    };
    expect(validateZonePolygon(okZone).ok).toBe(true);
    expect(validateZonePolygon({ ...okZone, polygon: okZone.polygon.slice(0, 2) }).ok).toBe(false);
    expect(validateZonePolygon({ ...okZone, polygon: [{ x: 1.5, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 0 }] }).ok).toBe(false);
    expect(validateZonePolygon({ ...okZone, imageBase64: 'AAAA' }).ok).toBe(false);
  });

  test('validates EvidenceReference bounds, required fields, and rejects raw media (EVT-002/FRM-004)', () => {
    const okRef = {
      eventId: 'evt-1',
      sessionId: 'sess-1',
      frameIdStart: 10,
      frameIdEnd: 14,
      moduleId: 'motion-zones',
      modelVersion: 'builtin-1.0.0',
      capturedAtUtc: '2026-12-25T11:30:00.000Z',
    };
    expect(validateEvidenceReference(okRef).ok).toBe(true);
    expect(validateEvidenceReference({ ...okRef, frameIdEnd: 8 }).ok).toBe(false);
    expect(validateEvidenceReference({ ...okRef, modelVersion: '' }).ok).toBe(false);
    expect(validateEvidenceReference({ ...okRef, frameIdStart: 0 }).ok).toBe(false);
    expect(validateEvidenceReference({ ...okRef, imageBase64: 'AAAA' }).ok).toBe(false);
  });

  test('validates AiQuestionRequest bounds and rejects raw media (AI-001/FRM-004)', () => {
    expect(validateAiQuestionRequest({ question: 'What changed recently?', maxEvents: 10, preferVlm: true }).ok).toBe(true);
    expect(validateAiQuestionRequest({ question: '' }).ok).toBe(false);
    expect(validateAiQuestionRequest({ question: 'x'.repeat(1001) }).ok).toBe(false);
    expect(validateAiQuestionRequest({ question: 'Count people', maxEvents: 0 }).ok).toBe(false);
    expect(validateAiQuestionRequest({ question: 'Count people', maxEvents: 51 }).ok).toBe(false);
    expect(validateAiQuestionRequest({ question: 'Count people', eventIds: [''] }).ok).toBe(false);
    expect(validateAiQuestionRequest({ question: 'Count people', imageBase64: 'AAAA' }).ok).toBe(false);
  });

  test('validates AutomationRuleCreate strictly (AUT-001/AUT-002/FRM-004)', () => {
    const ok = {
      name: 'Highlight open palm',
      triggerEventType: 'gesture.open_palm',
      conditions: [{ field: 'category', op: 'eq', value: 'gesture' }],
      actionType: 'VISUAL_HIGHLIGHT',
      cooldownMs: 1000,
    };
    expect(validateAutomationRuleCreate(ok).ok).toBe(true);
    expect(validateAutomationRuleCreate({ ...ok, actionType: 'SHELL_EXEC' }).ok).toBe(false);
    expect(validateAutomationRuleCreate({ ...ok, actionType: 'HTTP_WEBHOOK' }).ok).toBe(false);
    expect(validateAutomationRuleCreate({ ...ok, cooldownMs: 100 }).ok).toBe(false);
    expect(validateAutomationRuleCreate({ ...ok, conditions: [{ field: 'category', op: 'regex', value: '.*' }] }).ok).toBe(false);
    expect(validateAutomationRuleCreate({ ...ok, imageBase64: 'AAAA' }).ok).toBe(false);
  });

  test('validates HeatmapRequest bounds and rejects raw media (ANA-001/FRM-004)', () => {
    expect(validateHeatmapRequest({ cols: 8, rows: 6, points: [{ x: 0.2, y: 0.5 }] }).ok).toBe(true);
    expect(validateHeatmapRequest({ cols: 2, points: [] }).ok).toBe(false);
    expect(validateHeatmapRequest({ rows: 64, points: [] }).ok).toBe(false);
    expect(validateHeatmapRequest({ points: [{ x: 1.5, y: 0.2 }] }).ok).toBe(false);
    expect(validateHeatmapRequest({ points: [], imageBase64: 'AAAA' }).ok).toBe(false);
  });

  test('validates RTSP registration URLs & explicit licence acknowledgement (CAM-005)', () => {
    expect(
      validateRtspRegistration({
        endpoint: 'rtsp://user:pass@192.168.1.20:554/stream1',
        licenseAcknowledged: true,
      }).ok
    ).toBe(true);
    expect(
      validateRtspRegistration({
        endpoint: 'rtsps://192.168.1.20/stream1',
        licenseAcknowledged: true,
      }).ok
    ).toBe(true);
    expect(
      validateRtspRegistration({
        endpoint: 'http://192.168.1.20/video',
        licenseAcknowledged: true,
      }).ok
    ).toBe(false);
    expect(
      validateRtspRegistration({
        endpoint: 'rtsp://192.168.1.20/stream1',
        licenseAcknowledged: false,
      }).ok
    ).toBe(false);
    expect(
      validateRtspRegistration({
        endpoint: 'rtsp://192.168.1.20/stream1\r\nInjected',
        licenseAcknowledged: true,
      }).ok
    ).toBe(false);
  });

  test('validates PrivacyPolicyUpdate & SelectiveDeleteRequest (SEC-003/FRM-004)', () => {
    expect(validatePrivacyPolicyUpdate({ eventRetentionDays: 14, snapshotRetentionDays: 7, logRetentionDays: 14 }).ok).toBe(true);
    expect(validatePrivacyPolicyUpdate({ eventRetentionDays: 0 }).ok).toBe(false);
    expect(validatePrivacyPolicyUpdate({ logRetentionDays: 999 }).ok).toBe(false);
    expect(
      validateSelectiveDeleteRequest({ scopes: ['events', 'snapshots'], olderThanDays: 7, confirm: 'DELETE_SELECTED' }).ok
    ).toBe(true);
    expect(validateSelectiveDeleteRequest({ scopes: ['events'], confirm: 'NOPE' }).ok).toBe(false);
    expect(validateSelectiveDeleteRequest({ scopes: ['raw_sql'], confirm: 'DELETE_SELECTED' }).ok).toBe(false);
    expect(validateSelectiveDeleteRequest({ scopes: [], confirm: 'DELETE_SELECTED' }).ok).toBe(false);
    expect(
      validateSelectiveDeleteRequest({ scopes: ['events'], confirm: 'DELETE_SELECTED', imageBase64: 'AAAA' }).ok
    ).toBe(false);
  });
});

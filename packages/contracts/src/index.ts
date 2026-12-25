export const CONTRACT_VERSION = '1.0.0' as const;

export type CameraAdapterType = 'browser' | 'usb' | 'rtsp' | 'replay';

export type CameraSessionState =
  | 'IDLE'
  | 'REQUESTING_PERMISSION'
  | 'LIVE'
  | 'STOPPED'
  | 'PERMISSION_DENIED'
  | 'DEVICE_LOST'
  | 'OVERLOADED'
  | 'ERROR';

export interface CameraSource {
  id: string;
  name: string;
  adapterType: CameraAdapterType;
  enabled: boolean;
  isSimulatedReplay: boolean;
}

export interface CameraSession {
  sessionId: string;
  sourceId: string;
  state: CameraSessionState;
  width: number;
  height: number;
  fps: number | null;
  startedAtUtc: string;
  endedAtUtc?: string;
}

export interface FrameMetadata {
  sessionId: string;
  sourceId: string;
  frameId: number;
  width: number;
  height: number;
  capturedAtUtc: string;
  monotonicMs: number;
}

export interface BoundingBoxNorm {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Detection {
  classLabel: string;
  box: BoundingBoxNorm;
  confidence: number;
  task: string;
}

export interface HandLandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export interface HandLandmarks {
  handedness: 'Left' | 'Right' | 'Unknown';
  landmarks: HandLandmarkPoint[]; // 21 points
  fingerCount?: number;
}

export type GestureLabel =
  | 'open_palm'
  | 'closed_fist'
  | 'thumbs_up'
  | 'pointing_up'
  | 'victory_peace'
  | 'three_fingers'
  | 'four_fingers'
  | 'ok_pinch'
  | 'unknown';

export interface GestureConfig {
  extensionRatio: number;
  pinchDistanceNorm: number;
  debounceFrames: number;
  cooldownMs: number;
}

export interface ExtendedFingers {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

export interface HandGestureObservation {
  handedness: 'Left' | 'Right' | 'Unknown';
  fingerCount: number;
  extendedFingers: ExtendedFingers;
  gesture: GestureLabel;
  observableSummary: string;
  confidence: number;
  stabilized: boolean;
  holdFrames: number;
}

export interface PoseKeypoint {
  name: string;
  x: number;
  y: number;
  visibility: number;
}

export interface PoseKeypoints {
  keypoints: PoseKeypoint[];
  observablePosture?: ObservablePostureState;
}

export type ObservablePostureState =
  | 'standing-like'
  | 'sitting-like'
  | 'leaning-or-bent'
  | 'lying-or-floor-level'
  | 'unknown';

export interface PosePostureConfig {
  minJointVisibility: number;
  sittingKneeAngleDegMax: number;
  standingKneeAngleDegMin: number;
  torsoHorizontalAngleDegMax: number;
  debounceFrames: number;
}

export interface PosePostureObservation {
  posture: ObservablePostureState;
  confidence: number;
  visibleJointCount: number;
  totalJointCount: number;
  occludedJoints: string[];
  observableSummary: string;
  uncertainty: string;
  nonMedicalDisclaimer: string;
  stabilized: boolean;
  holdFrames: number;
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface ZonePolygon {
  id: string;
  sourceId: string;
  name: string;
  polygon: NormalizedPoint[];
}

export interface SpatialCalibration {
  frameWidthMeters: number;
  frameHeightMeters: number;
}

export type MotionDirection =
  | 'stationary'
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'up-left'
  | 'up-right'
  | 'down-left'
  | 'down-right';

export interface MotionObservation {
  trackId: string;
  tempLabel: string;
  displacementNorm: number;
  normalizedSpeedPerSec: number;
  direction: MotionDirection;
  isMoving: boolean;
  calibrated: boolean;
  physicalDistanceMeters: number | null;
  physicalSpeedMetersPerSec: number | null;
  calibrationNote: string;
}

export interface ZoneTransition {
  zoneId: string;
  zoneName: string;
  trackId: string;
  tempLabel: string;
  transition: 'entered' | 'exited' | 'dwelling';
  dwellMs: number;
  frameId: number;
  observedAtUtc: string;
}

export interface ObjectZoneOccupancy {
  zoneId: string;
  zoneName: string;
  objectTrackId: string;
  tempLabel: string;
  entityClass: string;
  status: 'entered' | 'dwelling' | 'exited';
  dwellMs: number;
  frameId: number;
}

export interface HandObjectProximity {
  handedness: 'Left' | 'Right' | 'Unknown';
  objectTrackId: string;
  tempLabel: string;
  entityClass: string;
  distanceNorm: number;
  near: boolean;
  holdMs: number;
  observableSummary: string;
  uncertainty: string;
}

export interface TemporaryTrack {
  trackId: string;
  sessionId: string;
  tempLabel: string; // e.g. "Person 01"
  entityClass: string;
  firstFrameId: number;
  lastFrameId: number;
  expiresOnSessionEnd: true;
}

export interface TrajectoryPoint {
  frameId: number;
  x: number;
  y: number;
  monotonicMs: number;
}

export interface ActiveTrackSnapshot extends TemporaryTrack {
  box: BoundingBoxNorm;
  confidence: number;
  velocityNormPerFrame: { dx: number; dy: number };
  missedFrames: number;
  trajectory: TrajectoryPoint[];
}

export type EventLifecycleState =
  | 'DETECTED'
  | 'OBSERVING'
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'RESOLVED'
  | 'DISMISSED';

export interface VisualObservation {
  id: string;
  sessionId: string;
  moduleId: string;
  frameId: number;
  observationType: string;
  confidence?: number;
  observedAtUtc: string;
  trackId?: string;
}

export interface EvidenceReference {
  eventId: string;
  sessionId: string;
  frameIdStart: number;
  frameIdEnd: number;
  moduleId: string;
  modelVersion: string;
  capturedAtUtc: string;
}

export interface EventRuleConfig {
  minConfirmFrames: number;
  maxGapFrames: number;
  cooldownMs: number;
}

export interface EventCandidateInput {
  sessionId: string;
  sourceId: string;
  zoneId?: string | null;
  trackId?: string | null;
  eventType: string;
  category: string;
  summary: string;
  frameId: number;
  moduleId: string;
  modelVersion: string;
  confidence?: number | null;
  observedAtUtc?: string;
  monotonicMs: number;
  evidencePayload?: Record<string, unknown>;
}

export interface EventTimelineFilter {
  sessionId?: string;
  sourceId?: string;
  category?: string;
  state?: EventLifecycleState;
  search?: string;
  limit?: number;
}

export interface ConfirmedEvent {
  id: string;
  sessionId: string;
  sourceId: string;
  eventType: string;
  category: string;
  lifecycleState: EventLifecycleState;
  summary: string;
  startedAtUtc: string;
  confirmedAtUtc?: string;
  endedAtUtc?: string;
  evidence: EvidenceReference[];
  contractVersion: typeof CONTRACT_VERSION;
}

export interface GroundedCommentary {
  isAiInterpretation: true;
  abstained: boolean;
  observedFacts: string[];
  evidenceRefs: string[];
  uncertainty: string;
  modelId: string;
  generatedAtUtc: string;
}

export type AiVlmStatus = 'READY' | 'OLLAMA_UNAVAILABLE' | 'NO_LOCAL_MODEL';

export interface AiCompanionStatus {
  loopbackOnly: true;
  endpoint: string;
  vlmReachable: boolean;
  vlmStatus: AiVlmStatus;
  installedModels: string[];
  groundingMode: 'ollama-vlm' | 'evidence-only';
  checkedAtUtc: string;
}

export interface AiQuestionRequest {
  question: string;
  sessionId?: string;
  eventIds?: string[];
  maxEvents?: number;
  preferVlm?: boolean;
}

export interface AiEvidenceEventItem {
  id: string;
  eventType: string;
  category: string;
  summary: string;
  startedAtUtc: string;
  confirmedAtUtc?: string | null;
  frameRange?: string;
}

export interface AiEvidenceTrackItem {
  trackId: string;
  tempLabel: string;
  entityClass: string;
  lastFrameId: number;
}

export interface AiEvidenceContext {
  sessionId?: string;
  confirmedEvents: AiEvidenceEventItem[];
  activeTracks: AiEvidenceTrackItem[];
}

export interface AiCompanionResponse {
  question: string;
  commentary: GroundedCommentary;
  vlmUsed: boolean;
  vlmStatus: AiVlmStatus;
  referencedEvents: AiEvidenceEventItem[];
}

export type ModelLifecycleState =
  | 'AVAILABLE'
  | 'DOWNLOADING'
  | 'VERIFYING'
  | 'INSTALLED'
  | 'LOADING'
  | 'READY'
  | 'FAILED'
  | 'DISABLED'
  | 'REMOVED';

export interface ModelManifest {
  id: string;
  name: string;
  version: string;
  task: string;
  publisher: string;
  sourceUrl: string;
  expectedSha256: string;
  sizeBytes: number;
  runtime: string;
  codeLicense: string;
  weightLicense: string;
  approvalStatus: 'PROPOSED' | 'UNDER_EVALUATION' | 'APPROVED' | 'REJECTED';
  lifecycleState: ModelLifecycleState;
}

export type ProcessingProfileId = 'balanced' | 'low-resource' | 'high-detail';

export interface ProcessingProfileConfig {
  id: ProcessingProfileId;
  name: string;
  targetAnalysisFps: number;
  maxQueueDepth: number;
  enabledModules: string[];
  highDetailGated: boolean;
  description: string;
}

export interface PipelineTelemetrySnapshot {
  profileId: ProcessingProfileId;
  queueDepth: number;
  maxQueueDepth: number;
  enqueuedFrames: number;
  processedFrames: number;
  droppedFrames: number;
  overloaded: boolean;
  overloadReason: string | null;
  previewFps: number | null;
  analysisFps: number | null;
  p50LatencyMs: number | null;
  p95LatencyMs: number | null;
  recommendedProfileId: ProcessingProfileId | null;
  updatedAtUtc: string;
}

export interface RuntimeHealth {
  bindAddress: '127.0.0.1';
  gatewayReady: boolean;
  visionWorkerHealthy: boolean;
  activeSessions: number;
  queueDepth: number;
  droppedFrames: number;
  previewFps: number | null;
  analysisFps: number | null;
  rawVideoStored: false;
  checkedAtUtc: string;
}

export const SAFE_LOCAL_AUTOMATION_ACTIONS = [
  'VISUAL_HIGHLIGHT',
  'LOCAL_CHIME',
  'DESKTOP_NOTIFICATION',
  'LOG_ENTRY',
  'FLAG_FOR_REVIEW',
] as const;

export type LocalAutomationActionType = (typeof SAFE_LOCAL_AUTOMATION_ACTIONS)[number];

export type AutomationExecutionStatus =
  | 'EXECUTED'
  | 'SKIPPED_COOLDOWN'
  | 'BLOCKED_CIRCUIT_BREAKER'
  | 'FAILED';

export interface AutomationCondition {
  field: string;
  op: 'eq' | 'gte' | 'lte' | 'in';
  value: string | number | string[];
}

export interface AutomationRule {
  id: string;
  name: string;
  triggerEventType: string;
  conditions: AutomationCondition[];
  actionType: LocalAutomationActionType;
  cooldownMs: number;
  enabled: boolean;
}

export interface AutomationExecutionRecord {
  id: string;
  ruleId: string;
  eventId: string | null;
  status: AutomationExecutionStatus;
  detail: string;
  executedAtUtc: string;
}

export interface ExperienceDefinition {
  id: string;
  name: string;
  category: 'gesture' | 'challenge' | 'motion';
  description: string;
  requiredModule: string;
  triggerEventTypes: string[];
  cooldownMs: number;
  optInDefault: false;
}

export interface ExperienceRuntimeState {
  id: string;
  active: boolean;
  score: number;
  triggerCount: number;
  targetCount?: number;
  lastFeedback: string | null;
  lastTriggeredAtUtc: string | null;
  startedAtUtc: string | null;
}

export interface AnalyticsCategoryCount {
  category: string;
  confirmedCount: number;
  avgDurationMs: number | null;
}

export interface AnalyticsZoneStat {
  zoneId: string;
  zoneName: string;
  confirmedCount: number;
}

export interface AnalyticsTimeBucket {
  bucketStartUtc: string;
  bucketEndUtc: string;
  total: number;
  byCategory: Record<string, number>;
}

export interface HeatmapGrid {
  cols: number;
  rows: number;
  sampleSize: number;
  maxCellCount: number;
  cells: number[][];
  normalized: number[][];
  coverageNote: string;
}

export interface AnalyticsSummaryReport {
  generatedAtUtc: string;
  sourceId: string | null;
  windowStartUtc: string | null;
  windowEndUtc: string | null;
  sampleSize: number;
  totalEventsInScope: number;
  confirmedCount: number;
  coverageRatio: number;
  rawVideoIncluded: false;
  byCategory: AnalyticsCategoryCount[];
  byZone: AnalyticsZoneStat[];
  timeline: AnalyticsTimeBucket[];
  note: string;
}

export interface MultiCameraSlotStatus {
  sourceId: string;
  sessionId: string;
  adapterType: CameraAdapterType;
  state: CameraSessionState;
  isSimulatedReplay: boolean;
  crossCameraLinkingAllowed: false;
  startedAtUtc: string;
}

export interface MultiCameraStatusSnapshot {
  multiCameraEnabled: boolean;
  rtspEnabled: boolean;
  maxConcurrentCameras: number;
  crossCameraReIdEnabled: false;
  activeCount: number;
  slots: MultiCameraSlotStatus[];
  note: string;
}

export const PRIVACY_DELETE_SCOPES = [
  'events',
  'observations',
  'tracks',
  'snapshots',
  'automations',
  'sessions',
  'audit',
  'settings',
] as const;

export type PrivacyDeleteScope = (typeof PRIVACY_DELETE_SCOPES)[number];

export interface PrivacyPolicyUpdateRequest {
  eventRetentionDays?: number;
  snapshotRetentionDays?: number;
  logRetentionDays?: number;
  rawMediaStorageEnabled?: boolean;
}

export interface SelectiveDeleteRequest {
  scopes: PrivacyDeleteScope[];
  olderThanDays?: number;
  sessionId?: string;
  category?: string;
  confirm: 'DELETE_SELECTED';
}

export interface WsEnvelope<T = unknown> {
  contractVersion: string;
  type: string;
  correlationId: string;
  sentAtUtc: string;
  payload: T;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

const FORBIDDEN_WS_KEYS = new Set([
  'framebytes',
  'imagebase64',
  'rawframe',
  'videoblob',
  'dataurl',
  'pixelbuffer',
]);

const FORBIDDEN_TRACK_KEYS = new Set([
  'faceembedding',
  'biometricvector',
  'identityname',
  'personname',
  'personemail',
  'emotion',
  'mood',
  'age',
  'gender',
  'ethnicity',
  'intent',
]);

const EVENT_TRANSITIONS: Record<EventLifecycleState, ReadonlySet<EventLifecycleState>> = {
  DETECTED: new Set(['OBSERVING', 'EXPIRED']),
  OBSERVING: new Set(['CONFIRMED', 'EXPIRED']),
  CONFIRMED: new Set(['RESOLVED', 'EXPIRED', 'DISMISSED']),
  EXPIRED: new Set([]),
  RESOLVED: new Set([]),
  DISMISSED: new Set([]),
};

export function isValidEventTransition(from: EventLifecycleState, to: EventLifecycleState): boolean {
  return EVENT_TRANSITIONS[from]?.has(to) ?? false;
}

function scanForbiddenWsValues(value: unknown, errors: string[], path = 'payload'): void {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/') || value.startsWith('data:video/')) {
      errors.push(`${path}: embedded media data URL is forbidden in WebSocket event messages (FRM-004)`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanForbiddenWsValues(item, errors, `${path}[${idx}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_WS_KEYS.has(k.toLowerCase())) {
        errors.push(`${path}.${k}: raw frame/image field is forbidden in WebSocket JSON messages (FRM-004)`);
      }
      scanForbiddenWsValues(v, errors, `${path}.${k}`);
    }
  }
}

export function validateWsEnvelope(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['Envelope must be an object'] };
  const env = input as Record<string, unknown>;
  if (typeof env.contractVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(env.contractVersion)) {
    errors.push('contractVersion must be a SemVer string');
  }
  if (typeof env.type !== 'string' || env.type.trim().length === 0) errors.push('type is required');
  if (typeof env.correlationId !== 'string' || env.correlationId.trim().length === 0) {
    errors.push('correlationId is required');
  }
  if (typeof env.sentAtUtc !== 'string' || Number.isNaN(Date.parse(env.sentAtUtc))) {
    errors.push('sentAtUtc must be a valid ISO timestamp');
  }
  scanForbiddenWsValues(env.payload, errors, 'payload');
  return { ok: errors.length === 0, errors };
}

export function validateTemporaryTrack(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['Track must be an object'] };
  const obj = input as Record<string, unknown>;
  for (const k of Object.keys(obj)) {
    if (FORBIDDEN_TRACK_KEYS.has(k.toLowerCase())) {
      errors.push(`Forbidden biometric/identity/hidden-state field "${k}" on TemporaryTrack`);
    }
  }
  if (obj.expiresOnSessionEnd !== true) errors.push('expiresOnSessionEnd must be true');
  if (typeof obj.tempLabel !== 'string' || !/^[A-Za-z]+\s+\d{2,}$/.test(obj.tempLabel)) {
    errors.push('tempLabel must be an anonymous label like "Person 01"');
  }
  return { ok: errors.length === 0, errors };
}

export function validateModelManifest(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['Manifest must be an object'] };
  const m = input as Record<string, unknown>;
  if (typeof m.expectedSha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(m.expectedSha256)) {
    errors.push('expectedSha256 must be a 64-character hex SHA-256 digest');
  }
  if (typeof m.codeLicense !== 'string' || m.codeLicense.trim().length === 0) {
    errors.push('codeLicense is required separately from weightLicense');
  }
  if (typeof m.weightLicense !== 'string' || m.weightLicense.trim().length === 0) {
    errors.push('weightLicense is required separately from codeLicense');
  }
  return { ok: errors.length === 0, errors };
}

export function validateAutomationRule(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['Rule must be an object'] };
  const r = input as Record<string, unknown>;
  if (!(SAFE_LOCAL_AUTOMATION_ACTIONS as readonly string[]).includes(String(r.actionType))) {
    errors.push(`Disallowed actionType "${String(r.actionType)}"; only safe local actions are permitted`);
  }
  if (typeof r.cooldownMs !== 'number' || r.cooldownMs < 250) {
    errors.push('cooldownMs must be >= 250ms to prevent rapid trigger loops');
  }
  return { ok: errors.length === 0, errors };
}

const VALID_CONDITION_OPS = new Set(['eq', 'gte', 'lte', 'in']);

export function validateAutomationRuleCreate(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['AutomationRule must be a plain object'] };
  }
  const r = input as Record<string, unknown>;
  if (typeof r.name !== 'string' || r.name.trim().length === 0 || r.name.length > 120) {
    errors.push('name must be a non-empty string (<= 120 chars)');
  }
  if (
    typeof r.triggerEventType !== 'string' ||
    r.triggerEventType.trim().length === 0 ||
    r.triggerEventType.length > 120
  ) {
    errors.push('triggerEventType must be a non-empty string (<= 120 chars)');
  }
  if (!Array.isArray(r.conditions) || r.conditions.length > 20) {
    errors.push('conditions must be an array of up to 20 items');
  } else {
    r.conditions.forEach((cond, idx) => {
      if (!cond || typeof cond !== 'object' || Array.isArray(cond)) {
        errors.push(`conditions[${idx}] must be an object`);
        return;
      }
      const c = cond as Record<string, unknown>;
      if (typeof c.field !== 'string' || c.field.trim().length === 0) {
        errors.push(`conditions[${idx}].field must be a non-empty string`);
      }
      if (typeof c.op !== 'string' || !VALID_CONDITION_OPS.has(c.op)) {
        errors.push(`conditions[${idx}].op must be one of eq, gte, lte, in`);
      }
      const valOk =
        typeof c.value === 'string' ||
        (typeof c.value === 'number' && Number.isFinite(c.value)) ||
        (Array.isArray(c.value) && c.value.every((v) => typeof v === 'string'));
      if (!valOk) {
        errors.push(`conditions[${idx}].value must be a string, finite number, or string[]`);
      }
    });
  }
  if (!(SAFE_LOCAL_AUTOMATION_ACTIONS as readonly string[]).includes(String(r.actionType))) {
    errors.push(`Disallowed actionType "${String(r.actionType)}"; only safe local actions are permitted`);
  }
  if (
    typeof r.cooldownMs !== 'number' ||
    !Number.isInteger(r.cooldownMs) ||
    r.cooldownMs < 250 ||
    r.cooldownMs > 3_600_000
  ) {
    errors.push('cooldownMs must be an integer between 250 and 3600000');
  }
  if (r.actionConfig !== undefined && (!r.actionConfig || typeof r.actionConfig !== 'object' || Array.isArray(r.actionConfig))) {
    errors.push('actionConfig must be a plain object when provided');
  }
  if (r.enabled !== undefined && typeof r.enabled !== 'boolean') {
    errors.push('enabled must be a boolean when provided');
  }
  scanForbiddenWsValues(r, errors, 'automationRule');
  return { ok: errors.length === 0, errors };
}

export function validateHeatmapRequest(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['HeatmapRequest must be a plain object'] };
  }
  const r = input as Record<string, unknown>;
  if (r.cols !== undefined && (typeof r.cols !== 'number' || !Number.isInteger(r.cols) || r.cols < 4 || r.cols > 32)) {
    errors.push('cols must be an integer between 4 and 32');
  }
  if (r.rows !== undefined && (typeof r.rows !== 'number' || !Number.isInteger(r.rows) || r.rows < 4 || r.rows > 32)) {
    errors.push('rows must be an integer between 4 and 32');
  }
  if (!Array.isArray(r.points) || r.points.length > 10_000) {
    errors.push('points must be an array of at most 10000 normalized points');
  } else {
    r.points.forEach((pt, idx) => {
      if (!pt || typeof pt !== 'object' || Array.isArray(pt)) {
        errors.push(`points[${idx}] must be an object`);
        return;
      }
      const p = pt as Record<string, unknown>;
      if (typeof p.x !== 'number' || !Number.isFinite(p.x) || p.x < 0 || p.x > 1) {
        errors.push(`points[${idx}].x must be finite in [0, 1]`);
      }
      if (typeof p.y !== 'number' || !Number.isFinite(p.y) || p.y < 0 || p.y > 1) {
        errors.push(`points[${idx}].y must be finite in [0, 1]`);
      }
    });
  }
  scanForbiddenWsValues(r, errors, 'heatmapRequest');
  return { ok: errors.length === 0, errors };
}

export function validateRtspRegistration(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['RTSP registration must be a plain object'] };
  }
  const r = input as Record<string, unknown>;
  if (typeof r.endpoint !== 'string' || r.endpoint.trim().length === 0 || r.endpoint.length > 512) {
    errors.push('endpoint must be a non-empty RTSP URL (<= 512 chars)');
  } else if (/[\r\n\0]/.test(r.endpoint)) {
    errors.push('endpoint must not contain control characters');
  } else {
    try {
      const u = new URL(r.endpoint.trim());
      if (u.protocol !== 'rtsp:' && u.protocol !== 'rtsps:') {
        errors.push('endpoint protocol must be rtsp:// or rtsps://');
      }
      if (!u.hostname) {
        errors.push('endpoint must include a valid host');
      }
    } catch {
      errors.push('endpoint must be a valid URL');
    }
  }
  if (r.licenseAcknowledged !== true) {
    errors.push('licenseAcknowledged must be true before registering an RTSP source (CAM-005)');
  }
  scanForbiddenWsValues(r, errors, 'rtspRegistration');
  return { ok: errors.length === 0, errors };
}

export function validatePrivacyPolicyUpdate(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['PrivacyPolicyUpdate must be a plain object'] };
  }
  const r = input as Record<string, unknown>;
  if (
    r.eventRetentionDays !== undefined &&
    (typeof r.eventRetentionDays !== 'number' || !Number.isInteger(r.eventRetentionDays) || r.eventRetentionDays < 1 || r.eventRetentionDays > 3650)
  ) {
    errors.push('eventRetentionDays must be an integer between 1 and 3650');
  }
  if (
    r.snapshotRetentionDays !== undefined &&
    (typeof r.snapshotRetentionDays !== 'number' || !Number.isInteger(r.snapshotRetentionDays) || r.snapshotRetentionDays < 1 || r.snapshotRetentionDays > 365)
  ) {
    errors.push('snapshotRetentionDays must be an integer between 1 and 365');
  }
  if (
    r.logRetentionDays !== undefined &&
    (typeof r.logRetentionDays !== 'number' || !Number.isInteger(r.logRetentionDays) || r.logRetentionDays < 1 || r.logRetentionDays > 365)
  ) {
    errors.push('logRetentionDays must be an integer between 1 and 365');
  }
  if (r.rawMediaStorageEnabled !== undefined && typeof r.rawMediaStorageEnabled !== 'boolean') {
    errors.push('rawMediaStorageEnabled must be a boolean');
  }
  scanForbiddenWsValues(r, errors, 'privacyPolicyUpdate');
  return { ok: errors.length === 0, errors };
}

export function validateSelectiveDeleteRequest(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['SelectiveDeleteRequest must be a plain object'] };
  }
  const r = input as Record<string, unknown>;
  if (r.confirm !== 'DELETE_SELECTED') {
    errors.push('confirm must equal "DELETE_SELECTED" to execute destructive deletion (SEC-003)');
  }
  if (!Array.isArray(r.scopes) || r.scopes.length === 0) {
    errors.push('scopes must be a non-empty array');
  } else {
    const allowed = new Set<string>(PRIVACY_DELETE_SCOPES);
    for (const s of r.scopes) {
      if (typeof s !== 'string' || !allowed.has(s)) {
        errors.push(`Invalid deletion scope "${String(s)}"`);
      }
    }
  }
  if (
    r.olderThanDays !== undefined &&
    (typeof r.olderThanDays !== 'number' || !Number.isInteger(r.olderThanDays) || r.olderThanDays < 0 || r.olderThanDays > 3650)
  ) {
    errors.push('olderThanDays must be an integer between 0 and 3650');
  }
  if (r.sessionId !== undefined && (typeof r.sessionId !== 'string' || r.sessionId.trim().length === 0)) {
    errors.push('sessionId must be a non-empty string when provided');
  }
  if (r.category !== undefined && (typeof r.category !== 'string' || r.category.trim().length === 0)) {
    errors.push('category must be a non-empty string when provided');
  }
  scanForbiddenWsValues(r, errors, 'selectiveDeleteRequest');
  return { ok: errors.length === 0, errors };
}

export function validateGroundedCommentary(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['Commentary must be an object'] };
  const c = input as Record<string, unknown>;
  if (c.isAiInterpretation !== true) errors.push('isAiInterpretation must be true');
  if (typeof c.uncertainty !== 'string' || c.uncertainty.trim().length === 0) {
    errors.push('uncertainty statement is required');
  }
  if (!Array.isArray(c.observedFacts)) errors.push('observedFacts must be an array');
  if (!Array.isArray(c.evidenceRefs)) errors.push('evidenceRefs must be an array');
  if (c.abstained === false && Array.isArray(c.evidenceRefs) && c.evidenceRefs.length === 0) {
    errors.push('Non-abstained commentary must cite at least one evidence reference');
  }
  return { ok: errors.length === 0, errors };
}

export function validateFrameMetadata(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['FrameMetadata must be a plain object'] };
  }
  const m = input as Record<string, unknown>;
  if (typeof m.sessionId !== 'string' || m.sessionId.trim().length === 0) {
    errors.push('sessionId must be a non-empty string');
  }
  if (typeof m.sourceId !== 'string' || m.sourceId.trim().length === 0) {
    errors.push('sourceId must be a non-empty string');
  }
  if (typeof m.frameId !== 'number' || !Number.isInteger(m.frameId) || m.frameId <= 0) {
    errors.push('frameId must be a positive integer');
  }
  if (typeof m.width !== 'number' || !Number.isInteger(m.width) || m.width <= 0) {
    errors.push('width must be a positive integer');
  }
  if (typeof m.height !== 'number' || !Number.isInteger(m.height) || m.height <= 0) {
    errors.push('height must be a positive integer');
  }
  if (typeof m.capturedAtUtc !== 'string' || Number.isNaN(Date.parse(m.capturedAtUtc))) {
    errors.push('capturedAtUtc must be a valid ISO timestamp');
  }
  if (typeof m.monotonicMs !== 'number' || !Number.isFinite(m.monotonicMs) || m.monotonicMs < 0) {
    errors.push('monotonicMs must be a finite non-negative number');
  }
  scanForbiddenWsValues(m, errors, 'frameMetadata');
  return { ok: errors.length === 0, errors };
}

export function validateTrajectoryPoint(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['TrajectoryPoint must be a plain object'] };
  }
  const p = input as Record<string, unknown>;
  if (typeof p.frameId !== 'number' || !Number.isInteger(p.frameId) || p.frameId <= 0) {
    errors.push('frameId must be a positive integer');
  }
  if (typeof p.x !== 'number' || !Number.isFinite(p.x) || p.x < 0 || p.x > 1) {
    errors.push('x must be a finite normalized number in [0, 1]');
  }
  if (typeof p.y !== 'number' || !Number.isFinite(p.y) || p.y < 0 || p.y > 1) {
    errors.push('y must be a finite normalized number in [0, 1]');
  }
  if (typeof p.monotonicMs !== 'number' || !Number.isFinite(p.monotonicMs) || p.monotonicMs < 0) {
    errors.push('monotonicMs must be a finite non-negative number');
  }
  return { ok: errors.length === 0, errors };
}

export function validateHandLandmarks(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['HandLandmarks must be a plain object'] };
  }
  const h = input as Record<string, unknown>;
  if (h.handedness !== 'Left' && h.handedness !== 'Right' && h.handedness !== 'Unknown') {
    errors.push('handedness must be Left, Right, or Unknown');
  }
  if (!Array.isArray(h.landmarks) || h.landmarks.length !== 21) {
    errors.push('landmarks must be an array of exactly 21 points');
  } else {
    h.landmarks.forEach((pt, idx) => {
      if (!pt || typeof pt !== 'object' || Array.isArray(pt)) {
        errors.push(`landmarks[${idx}] must be an object`);
        return;
      }
      const p = pt as Record<string, unknown>;
      if (typeof p.x !== 'number' || !Number.isFinite(p.x) || p.x < 0 || p.x > 1) {
        errors.push(`landmarks[${idx}].x must be finite in [0, 1]`);
      }
      if (typeof p.y !== 'number' || !Number.isFinite(p.y) || p.y < 0 || p.y > 1) {
        errors.push(`landmarks[${idx}].y must be finite in [0, 1]`);
      }
      if (typeof p.z !== 'number' || !Number.isFinite(p.z)) {
        errors.push(`landmarks[${idx}].z must be finite`);
      }
    });
  }
  scanForbiddenWsValues(h, errors, 'handLandmarks');
  return { ok: errors.length === 0, errors };
}

export function validatePoseKeypoints(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['PoseKeypoints must be a plain object'] };
  }
  const p = input as Record<string, unknown>;
  if (!Array.isArray(p.keypoints) || p.keypoints.length < 1 || p.keypoints.length > 33) {
    errors.push('keypoints must be an array of length 1 to 33');
  } else {
    p.keypoints.forEach((kp, idx) => {
      if (!kp || typeof kp !== 'object' || Array.isArray(kp)) {
        errors.push(`keypoints[${idx}] must be an object`);
        return;
      }
      const k = kp as Record<string, unknown>;
      if (typeof k.name !== 'string' || k.name.trim().length === 0) {
        errors.push(`keypoints[${idx}].name must be a non-empty string`);
      }
      if (typeof k.x !== 'number' || !Number.isFinite(k.x) || k.x < 0 || k.x > 1) {
        errors.push(`keypoints[${idx}].x must be finite in [0, 1]`);
      }
      if (typeof k.y !== 'number' || !Number.isFinite(k.y) || k.y < 0 || k.y > 1) {
        errors.push(`keypoints[${idx}].y must be finite in [0, 1]`);
      }
      if (typeof k.visibility !== 'number' || !Number.isFinite(k.visibility) || k.visibility < 0 || k.visibility > 1) {
        errors.push(`keypoints[${idx}].visibility must be finite in [0, 1]`);
      }
    });
  }
  scanForbiddenWsValues(p, errors, 'poseKeypoints');
  return { ok: errors.length === 0, errors };
}

export function validateZonePolygon(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['ZonePolygon must be a plain object'] };
  }
  const z = input as Record<string, unknown>;
  for (const key of ['id', 'sourceId', 'name'] as const) {
    if (typeof z[key] !== 'string' || (z[key] as string).trim().length === 0) {
      errors.push(`${key} must be a non-empty string`);
    }
  }
  if (!Array.isArray(z.polygon) || z.polygon.length < 3 || z.polygon.length > 32) {
    errors.push('polygon must be an array of 3 to 32 normalized points');
  } else {
    z.polygon.forEach((pt, idx) => {
      if (!pt || typeof pt !== 'object' || Array.isArray(pt)) {
        errors.push(`polygon[${idx}] must be an object`);
        return;
      }
      const p = pt as Record<string, unknown>;
      if (typeof p.x !== 'number' || !Number.isFinite(p.x) || p.x < 0 || p.x > 1) {
        errors.push(`polygon[${idx}].x must be finite in [0, 1]`);
      }
      if (typeof p.y !== 'number' || !Number.isFinite(p.y) || p.y < 0 || p.y > 1) {
        errors.push(`polygon[${idx}].y must be finite in [0, 1]`);
      }
    });
  }
  scanForbiddenWsValues(z, errors, 'zonePolygon');
  return { ok: errors.length === 0, errors };
}

export function validateEvidenceReference(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['EvidenceReference must be a plain object'] };
  }
  const e = input as Record<string, unknown>;
  for (const key of ['eventId', 'sessionId', 'moduleId', 'modelVersion'] as const) {
    if (typeof e[key] !== 'string' || (e[key] as string).trim().length === 0) {
      errors.push(`${key} must be a non-empty string`);
    }
  }
  if (typeof e.frameIdStart !== 'number' || !Number.isInteger(e.frameIdStart) || e.frameIdStart <= 0) {
    errors.push('frameIdStart must be a positive integer');
  }
  if (
    typeof e.frameIdEnd !== 'number' ||
    !Number.isInteger(e.frameIdEnd) ||
    (typeof e.frameIdStart === 'number' && e.frameIdEnd < e.frameIdStart)
  ) {
    errors.push('frameIdEnd must be an integer >= frameIdStart');
  }
  if (typeof e.capturedAtUtc !== 'string' || Number.isNaN(Date.parse(e.capturedAtUtc))) {
    errors.push('capturedAtUtc must be a valid ISO timestamp');
  }
  scanForbiddenWsValues(e, errors, 'evidenceReference');
  return { ok: errors.length === 0, errors };
}

export function validateAiQuestionRequest(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['AiQuestionRequest must be a plain object'] };
  }
  const r = input as Record<string, unknown>;
  if (typeof r.question !== 'string' || r.question.trim().length === 0 || r.question.length > 1000) {
    errors.push('question must be a non-empty string (<= 1000 chars)');
  }
  if (r.sessionId !== undefined && (typeof r.sessionId !== 'string' || r.sessionId.trim().length === 0)) {
    errors.push('sessionId must be a non-empty string when provided');
  }
  if (r.eventIds !== undefined) {
    if (!Array.isArray(r.eventIds) || r.eventIds.length > 50 || r.eventIds.some((x) => typeof x !== 'string' || x.trim().length === 0)) {
      errors.push('eventIds must be an array of up to 50 non-empty strings');
    }
  }
  if (r.maxEvents !== undefined && (typeof r.maxEvents !== 'number' || !Number.isInteger(r.maxEvents) || r.maxEvents < 1 || r.maxEvents > 50)) {
    errors.push('maxEvents must be an integer between 1 and 50');
  }
  if (r.preferVlm !== undefined && typeof r.preferVlm !== 'boolean') {
    errors.push('preferVlm must be a boolean');
  }
  scanForbiddenWsValues(r, errors, 'aiQuestionRequest');
  return { ok: errors.length === 0, errors };
}

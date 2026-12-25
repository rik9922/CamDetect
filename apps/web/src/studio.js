(() => {
  'use strict';

  const REPLAY_CLIP_URL = '/fixtures/synthetic_test_clip.mp4';
  const RUNTIME_HEALTH_URL = 'http://127.0.0.1:4310/api/v1/health';
  const DETECTIONS_STATUS_URL = 'http://127.0.0.1:4310/api/v1/detections/status';
  const ZONES_URL = 'http://127.0.0.1:4310/api/v1/zones';
  const EVENTS_URL = 'http://127.0.0.1:4310/api/v1/events';
  const AI_STATUS_URL = 'http://127.0.0.1:4310/api/v1/ai/status';
  const AI_ASK_URL = 'http://127.0.0.1:4310/api/v1/ai/ask';
  const EXPERIENCES_URL = 'http://127.0.0.1:4310/api/v1/experiences';
  const AUTOMATIONS_URL = 'http://127.0.0.1:4310/api/v1/automations';
  const AUTOMATION_EXECUTIONS_URL = 'http://127.0.0.1:4310/api/v1/automations/executions';
  const ANALYTICS_SUMMARY_URL = 'http://127.0.0.1:4310/api/v1/analytics/summary';
  const MULTI_CAMERA_STATUS_URL = 'http://127.0.0.1:4310/api/v1/multi-camera/status';
  const PRIVACY_URL = 'http://127.0.0.1:4310/api/v1/privacy';
  const PRIVACY_RETENTION_APPLY_URL = 'http://127.0.0.1:4310/api/v1/privacy/retention/apply';
  const PRIVACY_DELETE_URL = 'http://127.0.0.1:4310/api/v1/privacy/delete';
  const PRIVACY_WIPE_URL = 'http://127.0.0.1:4310/api/v1/privacy/wipe';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const PROHIBITED_LABELS = new Set([
    'identity', 'face_id', 'person_name', 'emotion', 'mood', 'smiling', 'happy',
    'angry', 'sad', 'fearful', 'disgusted', 'surprised', 'suspicious', 'criminal',
    'dishonest', 'intent', 'age', 'gender', 'ethnicity', 'race', 'demographic',
    'medical_diagnosis', 'fall_guaranteed',
  ]);
  const HIGH_DETAIL_MAX_P95_MS = 35;
  const LATENCY_WINDOW_SIZE = 120;
  const SATURATION_WINDOW_MS = 2000;
  const OVERLOAD_FACTOR = 1.5;
  const RECOVERY_FACTOR = 1.15;

  const PROFILES = {
    balanced: { id: 'balanced', label: 'Balanced', targetFps: 12, maxQueueDepth: 4 },
    'low-resource': { id: 'low-resource', label: 'Low Resource', targetFps: 6, maxQueueDepth: 2 },
    'high-detail': { id: 'high-detail', label: 'High Detail', targetFps: 24, maxQueueDepth: 4 },
  };

  const els = {
    videoStage: document.getElementById('videoStage'),
    video: document.getElementById('cameraVideo'),
    detectionOverlay: document.getElementById('detectionOverlay'),
    canvas: document.getElementById('samplingCanvas'),
    stageStateBadge: document.getElementById('stageStateBadge'),
    stageStateDot: document.getElementById('stageStateDot'),
    stageStateLabel: document.getElementById('stageStateLabel'),
    sourceLabelChip: document.getElementById('sourceLabelChip'),
    stageOverlayBadge: document.getElementById('stageOverlayBadge'),
    stageOverlayMetrics: document.getElementById('stageOverlayMetrics'),
    overloadAlert: document.getElementById('overloadAlert'),
    overloadBody: document.getElementById('overloadBody'),
    switchLowResourceBtn: document.getElementById('switchLowResourceBtn'),
    errorAlert: document.getElementById('errorAlert'),
    errorTitle: document.getElementById('errorTitle'),
    errorBody: document.getElementById('errorBody'),
    deviceSelect: document.getElementById('deviceSelect'),
    resolutionSelect: document.getElementById('resolutionSelect'),
    fpsSelect: document.getElementById('fpsSelect'),
    profileSelect: document.getElementById('profileSelect'),
    startLiveBtn: document.getElementById('startLiveBtn'),
    emptyStartBtn: document.getElementById('emptyStartBtn'),
    loadReplayBtn: document.getElementById('loadReplayBtn'),
    emptyReplayBtn: document.getElementById('emptyReplayBtn'),
    refreshDevicesBtn: document.getElementById('refreshDevicesBtn'),
    reconnectBtn: document.getElementById('reconnectBtn'),
    stopBtn: document.getElementById('stopBtn'),
    stopAllBtn: document.getElementById('stopAllBtn'),
    aspectBtn: document.getElementById('aspectBtn'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    clearLogBtn: document.getElementById('clearLogBtn'),
    lifecycleLog: document.getElementById('lifecycleLog'),
    runtimePill: document.getElementById('runtimePill'),
    runtimeDetail: document.getElementById('runtimeDetail'),
    sidebarRuntimeDot: document.getElementById('sidebarRuntimeDot'),
    sidebarRuntimeText: document.getElementById('sidebarRuntimeText'),
    metricRes: document.getElementById('metricRes'),
    metricNegFps: document.getElementById('metricNegFps'),
    metricSampleFps: document.getElementById('metricSampleFps'),
    metricLatency: document.getElementById('metricLatency'),
    metricQueue: document.getElementById('metricQueue'),
    metricDropped: document.getElementById('metricDropped'),
    metricFrames: document.getElementById('metricFrames'),
    metricProfile: document.getElementById('metricProfile'),
    detectorStatusPill: document.getElementById('detectorStatusPill'),
    detectorNote: document.getElementById('detectorNote'),
    togglePersonOverlay: document.getElementById('togglePersonOverlay'),
    toggleObjectOverlay: document.getElementById('toggleObjectOverlay'),
    toggleTrajectoryOverlay: document.getElementById('toggleTrajectoryOverlay'),
    toggleHandOverlay: document.getElementById('toggleHandOverlay'),
    togglePoseOverlay: document.getElementById('togglePoseOverlay'),
    toggleZoneOverlay: document.getElementById('toggleZoneOverlay'),
    toggleProximityOverlay: document.getElementById('toggleProximityOverlay'),
    confidenceSlider: document.getElementById('confidenceSlider'),
    confidenceValue: document.getElementById('confidenceValue'),
    eventsCountPill: document.getElementById('eventsCountPill'),
    eventStateFilter: document.getElementById('eventStateFilter'),
    eventCategoryFilter: document.getElementById('eventCategoryFilter'),
    eventSearchInput: document.getElementById('eventSearchInput'),
    eventsList: document.getElementById('eventsList'),
    eventDetailPanel: document.getElementById('eventDetailPanel'),
    aiStatusPill: document.getElementById('aiStatusPill'),
    aiQuestionInput: document.getElementById('aiQuestionInput'),
    aiTokenInput: document.getElementById('aiTokenInput'),
    aiAskBtn: document.getElementById('aiAskBtn'),
    aiResponseBox: document.getElementById('aiResponseBox'),
    experiencesCountPill: document.getElementById('experiencesCountPill'),
    experiencesList: document.getElementById('experiencesList'),
    automationsCountPill: document.getElementById('automationsCountPill'),
    automationsList: document.getElementById('automationsList'),
    executionsList: document.getElementById('executionsList'),
    analyticsSamplePill: document.getElementById('analyticsSamplePill'),
    analyticsConfirmed: document.getElementById('analyticsConfirmed'),
    analyticsCoverage: document.getElementById('analyticsCoverage'),
    analyticsCategories: document.getElementById('analyticsCategories'),
    analyticsZones: document.getElementById('analyticsZones'),
    analyticsBreakdownList: document.getElementById('analyticsBreakdownList'),
    multiCamStatusPill: document.getElementById('multiCamStatusPill'),
    rtspStatusPill: document.getElementById('rtspStatusPill'),
    multiCamSlotsList: document.getElementById('multiCamSlotsList'),
    privacyStoragePill: document.getElementById('privacyStoragePill'),
    privacyPolicyText: document.getElementById('privacyPolicyText'),
    applyRetentionBtn: document.getElementById('applyRetentionBtn'),
    deleteEventsBtn: document.getElementById('deleteEventsBtn'),
    wipeAllBtn: document.getElementById('wipeAllBtn'),
    privacyStatusMsg: document.getElementById('privacyStatusMsg'),
  };

  const ctx = els.canvas.getContext('2d', { willReadFrequently: false });

  let currentState = 'IDLE';
  let activeProfileId = 'balanced';
  let activeSourceLabel = 'No source active';
  let activeStream = null;
  let lastMode = null; // 'live' | 'replay' | null
  let lastOptions = null;
  let samplingTimer = null;
  let frameQueue = [];
  let frameIdSeq = 0;
  let droppedFrames = 0;
  let sampleWindowStart = 0;
  let sampleWindowCount = 0;
  let latencySamples = [];
  let saturatedSinceMs = null;
  let overloaded = false;
  let overloadReason = null;
  let coverMode = false;

  function timeTag() {
    return new Date().toISOString().slice(11, 19);
  }

  function appendLog(message) {
    const li = document.createElement('li');
    const msg = document.createElement('span');
    msg.textContent = message;
    const t = document.createElement('span');
    t.className = 'log-time';
    t.textContent = timeTag();
    li.appendChild(msg);
    li.appendChild(t);
    els.lifecycleLog.prepend(li);
    while (els.lifecycleLog.children.length > 40) {
      els.lifecycleLog.removeChild(els.lifecycleLog.lastChild);
    }
  }

  function getActiveProfile() {
    return PROFILES[activeProfileId] || PROFILES.balanced;
  }

  function percentile(sorted, p) {
    if (sorted.length === 0) return null;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return sorted[idx];
  }

  function showError(title, body) {
    els.errorTitle.textContent = title;
    els.errorBody.textContent = body;
    els.errorAlert.classList.add('visible');
  }

  function clearError() {
    els.errorAlert.classList.remove('visible');
    els.errorTitle.textContent = '';
    els.errorBody.textContent = '';
  }

  function updateOverloadUi(isOverloaded, reason) {
    overloaded = isOverloaded;
    overloadReason = reason || null;
    els.overloadAlert.classList.toggle('visible', overloaded);
    els.overloadBody.textContent = overloaded ? (overloadReason || 'Processing load exceeded profile target.') : '';
  }

  function updateHighDetailGate(p95Ms) {
    const opt = els.profileSelect.querySelector('option[value="high-detail"]');
    if (!opt) return;
    const unlocked = typeof p95Ms === 'number' && Number.isFinite(p95Ms) && p95Ms < HIGH_DETAIL_MAX_P95_MS;
    opt.disabled = !unlocked;
    if (!unlocked && activeProfileId === 'high-detail') {
      applyProfile('balanced', 'High Detail re-gated after latency rise');
    }
  }

  function resetMetrics() {
    frameQueue = [];
    frameIdSeq = 0;
    droppedFrames = 0;
    sampleWindowStart = 0;
    sampleWindowCount = 0;
    latencySamples = [];
    saturatedSinceMs = null;
    updateOverloadUi(false, null);

    const prof = getActiveProfile();
    els.metricRes.textContent = '—';
    els.metricNegFps.textContent = '—';
    els.metricSampleFps.textContent = '—';
    els.metricLatency.textContent = '—';
    els.metricQueue.textContent = `0 / ${prof.maxQueueDepth}`;
    els.metricDropped.textContent = '0';
    els.metricFrames.textContent = '0';
    els.metricProfile.textContent = prof.label;
    els.stageOverlayMetrics.textContent = '— × — · — FPS';
    updateHighDetailGate(null);
  }

  function setUiState(nextState, sourceLabel) {
    currentState = nextState;
    if (sourceLabel) activeSourceLabel = sourceLabel;

    const map = {
      IDLE: { pill: 'pill pill-idle', dot: 'dot', label: 'IDLE · Camera Off', overlay: 'No Active Feed' },
      REQUESTING_PERMISSION: { pill: 'pill pill-warning', dot: 'dot', label: 'REQUESTING PERMISSION', overlay: 'Awaiting Permission' },
      LIVE: { pill: 'pill pill-live', dot: 'dot live', label: 'LIVE · Webcam Active', overlay: 'LIVE CAMERA' },
      REPLAY_ACTIVE: { pill: 'pill pill-replay', dot: 'dot replay', label: 'REPLAY · Not LIVE', overlay: 'REPLAY · Not LIVE' },
      OVERLOADED: { pill: 'pill pill-warning', dot: 'dot', label: 'OVERLOADED · Reduced Processing', overlay: 'OVERLOADED' },
      STOPPED: { pill: 'pill pill-stopped', dot: 'dot', label: 'STOPPED · Tracks Released', overlay: 'Stopped' },
      PERMISSION_DENIED: { pill: 'pill pill-error', dot: 'dot error', label: 'PERMISSION DENIED', overlay: 'Permission Denied' },
      DEVICE_LOST: { pill: 'pill pill-error', dot: 'dot error', label: 'DEVICE LOST', overlay: 'Device Lost' },
      BUSY: { pill: 'pill pill-error', dot: 'dot error', label: 'DEVICE BUSY', overlay: 'Camera Busy' },
      INSECURE_CONTEXT: { pill: 'pill pill-error', dot: 'dot error', label: 'INSECURE CONTEXT', overlay: 'HTTPS / Loopback Required' },
      UNSUPPORTED: { pill: 'pill pill-error', dot: 'dot error', label: 'UNSUPPORTED BROWSER', overlay: 'Unsupported' },
      ERROR: { pill: 'pill pill-error', dot: 'dot error', label: 'ERROR', overlay: 'Capture Error' },
    };

    const effective = overloaded && (nextState === 'LIVE' || nextState === 'REPLAY_ACTIVE') ? 'OVERLOADED' : nextState;
    const meta = map[effective] || map.ERROR;
    els.stageStateBadge.className = meta.pill;
    els.stageStateDot.className = meta.dot;
    els.stageStateLabel.textContent = meta.label;
    els.stageOverlayBadge.textContent = meta.overlay;

    const hasMedia = nextState === 'LIVE' || nextState === 'REPLAY_ACTIVE';
    els.videoStage.classList.toggle('has-media', hasMedia);
    els.stopBtn.disabled = !hasMedia;
    els.reconnectBtn.disabled = !lastMode || nextState === 'REQUESTING_PERMISSION';
    els.sourceLabelChip.textContent = hasMedia ? activeSourceLabel : (sourceLabel || 'No source active');
  }

  function stopSamplingLoop() {
    if (samplingTimer !== null) {
      clearInterval(samplingTimer);
      samplingTimer = null;
    }
  }

  function evaluatePipelineOverload(nowMs, p95Ms) {
    const prof = getActiveProfile();
    const targetInterval = 1000 / prof.targetFps;

    if (frameQueue.length >= prof.maxQueueDepth) {
      if (saturatedSinceMs === null) saturatedSinceMs = nowMs;
    } else {
      saturatedSinceMs = null;
    }

    const saturatedTooLong = saturatedSinceMs !== null && (nowMs - saturatedSinceMs) >= SATURATION_WINDOW_MS;
    const latencyTooHigh = latencySamples.length >= 5 && p95Ms !== null && p95Ms > OVERLOAD_FACTOR * targetInterval;

    if (saturatedTooLong) {
      if (!overloaded) {
        updateOverloadUi(true, `Queue stayed full (${frameQueue.length}/${prof.maxQueueDepth}) for >= ${SATURATION_WINDOW_MS} ms.`);
        setUiState(currentState);
        appendLog('OVERLOADED: sustained queue saturation.');
      }
    } else if (latencyTooHigh) {
      if (!overloaded) {
        updateOverloadUi(true, `p95 latency (${p95Ms.toFixed(1)} ms) exceeded ${OVERLOAD_FACTOR}× target (${targetInterval.toFixed(1)} ms).`);
        setUiState(currentState);
        appendLog('OVERLOADED: high sample latency.');
      }
    } else if (
      overloaded &&
      frameQueue.length < prof.maxQueueDepth &&
      (p95Ms === null || p95Ms <= RECOVERY_FACTOR * targetInterval)
    ) {
      updateOverloadUi(false, null);
      setUiState(currentState);
      appendLog('Pipeline recovered from OVERLOADED state.');
    }
  }

  function startSamplingLoop() {
    stopSamplingLoop();
    const prof = getActiveProfile();
    const intervalMs = Math.max(40, Math.round(1000 / prof.targetFps));
    sampleWindowStart = performance.now();
    sampleWindowCount = 0;

    samplingTimer = setInterval(() => {
      if (currentState !== 'LIVE' && currentState !== 'REPLAY_ACTIVE') return;
      if (els.video.readyState < 2 || els.video.videoWidth === 0 || !ctx) return;

      const nowMs = performance.now();
      frameIdSeq += 1;
      const meta = {
        frameId: frameIdSeq,
        width: els.video.videoWidth,
        height: els.video.videoHeight,
        capturedAtUtc: new Date().toISOString(),
        monotonicMs: nowMs,
      };

      // Bounded drop-oldest queue
      if (frameQueue.length >= prof.maxQueueDepth) {
        frameQueue.shift();
        droppedFrames += 1;
        els.metricDropped.textContent = String(droppedFrames);
      }
      frameQueue.push(meta);

      // Consume one frame immediately off-screen
      const item = frameQueue.shift();
      let p50Ms = null;
      let p95Ms = null;
      if (item) {
        const t0 = performance.now();
        ctx.drawImage(els.video, 0, 0, els.canvas.width, els.canvas.height);
        const latencyMs = performance.now() - t0;

        latencySamples.push(latencyMs);
        while (latencySamples.length > LATENCY_WINDOW_SIZE) {
          latencySamples.shift();
        }
        const sorted = [...latencySamples].sort((a, b) => a - b);
        p50Ms = percentile(sorted, 50);
        p95Ms = percentile(sorted, 95);
        els.metricLatency.textContent = `${p50Ms.toFixed(1)} / ${p95Ms.toFixed(1)} ms`;
        updateHighDetailGate(p95Ms);

        sampleWindowCount += 1;
        els.metricFrames.textContent = String(frameIdSeq);
      }

      els.metricQueue.textContent = `${frameQueue.length} / ${prof.maxQueueDepth}`;

      const elapsedSec = (nowMs - sampleWindowStart) / 1000;
      if (elapsedSec >= 1.0) {
        const measuredFps = sampleWindowCount / elapsedSec;
        els.metricSampleFps.textContent = measuredFps.toFixed(1);
        sampleWindowStart = nowMs;
        sampleWindowCount = 0;
      }

      evaluatePipelineOverload(nowMs, p95Ms);
    }, intervalMs);
  }

  function applyProfile(profileId, reason) {
    const next = PROFILES[profileId] || PROFILES.balanced;
    activeProfileId = next.id;
    els.profileSelect.value = next.id;
    els.metricProfile.textContent = next.label;

    while (frameQueue.length > next.maxQueueDepth) {
      frameQueue.shift();
      droppedFrames += 1;
    }
    els.metricQueue.textContent = `${frameQueue.length} / ${next.maxQueueDepth}`;
    els.metricDropped.textContent = String(droppedFrames);
    saturatedSinceMs = null;

    if (currentState === 'LIVE' || currentState === 'REPLAY_ACTIVE') {
      startSamplingLoop();
    }
    if (reason) {
      appendLog(`Profile -> ${next.label} (${next.targetFps} Hz, queue ${next.maxQueueDepth}): ${reason}`);
    }
  }

  let lastDetections = [];
  let lastTracks = [];
  let lastHands = [];
  let lastPoses = [];
  let lastZones = [];
  let lastProximities = [];

  const POSE_EDGES = [
    ['left_shoulder', 'right_shoulder'],
    ['left_shoulder', 'left_elbow'], ['left_elbow', 'left_wrist'],
    ['right_shoulder', 'right_elbow'], ['right_elbow', 'right_wrist'],
    ['left_shoulder', 'left_hip'], ['right_shoulder', 'right_hip'],
    ['left_hip', 'right_hip'],
    ['left_hip', 'left_knee'], ['left_knee', 'left_ankle'],
    ['right_hip', 'right_knee'], ['right_knee', 'right_ankle'],
  ];

  const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17],
  ];

  function clearDetectionOverlay() {
    lastDetections = [];
    lastTracks = [];
    lastHands = [];
    lastPoses = [];
    lastZones = [];
    lastProximities = [];
    if (!els.detectionOverlay) return;
    while (els.detectionOverlay.firstChild) {
      els.detectionOverlay.removeChild(els.detectionOverlay.firstChild);
    }
  }

  function renderProximities(proximities) {
    if (!els.detectionOverlay) return;
    lastProximities = Array.isArray(proximities) ? proximities : [];
    els.detectionOverlay.querySelectorAll('[data-layer="proximity"]').forEach((el) => el.remove());
    if (els.toggleProximityOverlay && !els.toggleProximityOverlay.checked) return;

    for (const p of lastProximities) {
      if (!p || !p.near || !p.from || !p.to) continue;
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('data-layer', 'proximity');
      line.setAttribute('x1', (Math.max(0, Math.min(1, p.from.x)) * 1000).toFixed(1));
      line.setAttribute('y1', (Math.max(0, Math.min(1, p.from.y)) * 1000).toFixed(1));
      line.setAttribute('x2', (Math.max(0, Math.min(1, p.to.x)) * 1000).toFixed(1));
      line.setAttribute('y2', (Math.max(0, Math.min(1, p.to.y)) * 1000).toFixed(1));
      line.setAttribute('stroke', '#147D73');
      line.setAttribute('stroke-width', '2.5');
      line.setAttribute('stroke-dasharray', '4 4');
      els.detectionOverlay.appendChild(line);

      const mx = ((Math.max(0, Math.min(1, p.from.x)) + Math.max(0, Math.min(1, p.to.x))) / 2) * 1000;
      const my = ((Math.max(0, Math.min(1, p.from.y)) + Math.max(0, Math.min(1, p.to.y))) / 2) * 1000;
      const tag = document.createElementNS(SVG_NS, 'text');
      tag.setAttribute('data-layer', 'proximity');
      tag.setAttribute('x', mx.toFixed(1));
      tag.setAttribute('y', Math.max(18, my - 6).toFixed(1));
      tag.setAttribute('fill', '#E1F2EE');
      tag.setAttribute('font-size', '13');
      tag.setAttribute('font-weight', '600');
      tag.textContent = 'near · 2D only';
      els.detectionOverlay.appendChild(tag);
    }
  }

  function renderZones(zones) {
    if (!els.detectionOverlay) return;
    lastZones = Array.isArray(zones) ? zones : [];
    els.detectionOverlay.querySelectorAll('[data-layer="zone"]').forEach((el) => el.remove());
    if (els.toggleZoneOverlay && !els.toggleZoneOverlay.checked) return;

    for (const z of lastZones) {
      if (!z || !Array.isArray(z.polygon) || z.polygon.length < 3) continue;
      const pts = z.polygon
        .map((p) => `${(Math.max(0, Math.min(1, p.x)) * 1000).toFixed(1)},${(Math.max(0, Math.min(1, p.y)) * 1000).toFixed(1)}`)
        .join(' ');
      const poly = document.createElementNS(SVG_NS, 'polygon');
      poly.setAttribute('data-layer', 'zone');
      poly.setAttribute('points', pts);
      poly.setAttribute('fill', 'rgba(197, 138, 53, 0.10)');
      poly.setAttribute('stroke', '#C58A35');
      poly.setAttribute('stroke-width', '2.5');
      poly.setAttribute('stroke-dasharray', '8 5');
      els.detectionOverlay.appendChild(poly);

      if (typeof z.name === 'string' && z.polygon[0]) {
        const label = document.createElementNS(SVG_NS, 'text');
        label.setAttribute('data-layer', 'zone');
        label.setAttribute('x', (Math.max(0, Math.min(1, z.polygon[0].x)) * 1000 + 8).toFixed(1));
        label.setAttribute('y', Math.max(18, Math.max(0, Math.min(1, z.polygon[0].y)) * 1000 + 18).toFixed(1));
        label.setAttribute('fill', '#FDE7BE');
        label.setAttribute('font-size', '14');
        label.setAttribute('font-weight', '600');
        label.textContent = z.name;
        els.detectionOverlay.appendChild(label);
      }
    }
  }

  function renderPose(poses) {
    if (!els.detectionOverlay) return;
    lastPoses = Array.isArray(poses) ? poses : [];
    els.detectionOverlay.querySelectorAll('[data-layer="pose"]').forEach((el) => el.remove());
    if (els.togglePoseOverlay && !els.togglePoseOverlay.checked) return;

    for (const pose of lastPoses) {
      if (!pose || !Array.isArray(pose.keypoints)) continue;
      const byName = new Map();
      for (const kp of pose.keypoints) {
        if (kp && typeof kp.name === 'string') byName.set(kp.name.toLowerCase(), kp);
      }
      for (const [a, b] of POSE_EDGES) {
        const pa = byName.get(a);
        const pb = byName.get(b);
        if (!pa || !pb) continue;
        const occluded = pa.visibility < 0.5 || pb.visibility < 0.5;
        const line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('data-layer', 'pose');
        line.setAttribute('x1', (Math.max(0, Math.min(1, pa.x)) * 1000).toFixed(1));
        line.setAttribute('y1', (Math.max(0, Math.min(1, pa.y)) * 1000).toFixed(1));
        line.setAttribute('x2', (Math.max(0, Math.min(1, pb.x)) * 1000).toFixed(1));
        line.setAttribute('y2', (Math.max(0, Math.min(1, pb.y)) * 1000).toFixed(1));
        line.setAttribute('stroke', '#C58A35');
        line.setAttribute('stroke-width', occluded ? '2' : '3');
        if (occluded) {
          line.setAttribute('stroke-dasharray', '6 5');
          line.setAttribute('stroke-opacity', '0.5');
        }
        els.detectionOverlay.appendChild(line);
      }
      for (const kp of pose.keypoints) {
        const occluded = kp.visibility < 0.5;
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('data-layer', 'pose');
        dot.setAttribute('cx', (Math.max(0, Math.min(1, kp.x)) * 1000).toFixed(1));
        dot.setAttribute('cy', (Math.max(0, Math.min(1, kp.y)) * 1000).toFixed(1));
        dot.setAttribute('r', '5');
        dot.setAttribute('fill', occluded ? 'none' : '#C58A35');
        dot.setAttribute('stroke', '#C58A35');
        dot.setAttribute('stroke-width', '2');
        els.detectionOverlay.appendChild(dot);
      }
      if (pose.observablePosture && pose.keypoints[0]) {
        const tag = document.createElementNS(SVG_NS, 'text');
        tag.setAttribute('data-layer', 'pose');
        tag.setAttribute('x', (Math.max(0, Math.min(1, pose.keypoints[0].x)) * 1000).toFixed(1));
        tag.setAttribute('y', Math.max(20, Math.max(0, Math.min(1, pose.keypoints[0].y)) * 1000 - 14).toFixed(1));
        tag.setAttribute('fill', '#FFFFFF');
        tag.setAttribute('font-size', '14');
        tag.setAttribute('font-weight', '600');
        tag.textContent = `${pose.observablePosture} · non-medical`;
        els.detectionOverlay.appendChild(tag);
      }
    }
  }

  function renderHands(hands) {
    if (!els.detectionOverlay) return;
    lastHands = Array.isArray(hands) ? hands : [];
    els.detectionOverlay.querySelectorAll('[data-layer="hand"]').forEach((el) => el.remove());
    if (els.toggleHandOverlay && !els.toggleHandOverlay.checked) return;

    for (const hand of lastHands) {
      if (!hand || !Array.isArray(hand.landmarks) || hand.landmarks.length !== 21) continue;
      for (const [a, b] of HAND_CONNECTIONS) {
        const pa = hand.landmarks[a];
        const pb = hand.landmarks[b];
        if (!pa || !pb) continue;
        const line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('data-layer', 'hand');
        line.setAttribute('x1', (Math.max(0, Math.min(1, pa.x)) * 1000).toFixed(1));
        line.setAttribute('y1', (Math.max(0, Math.min(1, pa.y)) * 1000).toFixed(1));
        line.setAttribute('x2', (Math.max(0, Math.min(1, pb.x)) * 1000).toFixed(1));
        line.setAttribute('y2', (Math.max(0, Math.min(1, pb.y)) * 1000).toFixed(1));
        line.setAttribute('stroke', '#147D73');
        line.setAttribute('stroke-width', '2.5');
        els.detectionOverlay.appendChild(line);
      }
      for (const pt of hand.landmarks) {
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('data-layer', 'hand');
        dot.setAttribute('cx', (Math.max(0, Math.min(1, pt.x)) * 1000).toFixed(1));
        dot.setAttribute('cy', (Math.max(0, Math.min(1, pt.y)) * 1000).toFixed(1));
        dot.setAttribute('r', '4');
        dot.setAttribute('fill', '#9CCB48');
        els.detectionOverlay.appendChild(dot);
      }
      if (typeof hand.fingerCount === 'number' && hand.landmarks[0]) {
        const wx = Math.max(0, Math.min(1, hand.landmarks[0].x)) * 1000;
        const wy = Math.max(0, Math.min(1, hand.landmarks[0].y)) * 1000;
        const tag = document.createElementNS(SVG_NS, 'text');
        tag.setAttribute('data-layer', 'hand');
        tag.setAttribute('x', wx.toFixed(1));
        tag.setAttribute('y', Math.min(990, wy + 22).toFixed(1));
        tag.setAttribute('fill', '#FFFFFF');
        tag.setAttribute('font-size', '14');
        tag.setAttribute('font-weight', '600');
        tag.textContent = `${hand.fingerCount} fingers${hand.gesture ? ` · ${hand.gesture}` : ''}`;
        els.detectionOverlay.appendChild(tag);
      }
    }
  }

  function renderTracks(tracks) {
    if (!els.detectionOverlay) return;
    lastTracks = Array.isArray(tracks) ? tracks : [];
    const existing = els.detectionOverlay.querySelectorAll('[data-layer="track"]');
    existing.forEach((el) => el.remove());

    const showTraj = els.toggleTrajectoryOverlay ? els.toggleTrajectoryOverlay.checked : true;
    const anonRe = /^[A-Za-z]+\s+\d{2,}$/;

    for (const trk of lastTracks) {
      if (!trk || typeof trk.tempLabel !== 'string' || !anonRe.test(trk.tempLabel)) continue;
      if (isProhibitedDetectionLabel(trk.entityClass || '')) continue;

      if (showTraj && Array.isArray(trk.trajectory) && trk.trajectory.length >= 2) {
        const pts = trk.trajectory
          .map((pt) => `${(Math.max(0, Math.min(1, pt.x)) * 1000).toFixed(1)},${(Math.max(0, Math.min(1, pt.y)) * 1000).toFixed(1)}`)
          .join(' ');
        const poly = document.createElementNS(SVG_NS, 'polyline');
        poly.setAttribute('data-layer', 'track');
        poly.setAttribute('fill', 'none');
        poly.setAttribute('stroke', '#9CCB48');
        poly.setAttribute('stroke-width', '3');
        poly.setAttribute('stroke-linecap', 'round');
        poly.setAttribute('stroke-linejoin', 'round');
        poly.setAttribute('points', pts);
        els.detectionOverlay.appendChild(poly);
      }

      if (trk.box) {
        const tx = Math.max(0, Math.min(1, trk.box.x)) * 1000;
        const ty = Math.max(0, Math.min(1, trk.box.y)) * 1000;
        const pill = document.createElementNS(SVG_NS, 'rect');
        pill.setAttribute('data-layer', 'track');
        pill.setAttribute('x', tx.toFixed(1));
        pill.setAttribute('y', Math.max(2, ty - 28).toFixed(1));
        pill.setAttribute('width', '96');
        pill.setAttribute('height', '22');
        pill.setAttribute('rx', '6');
        pill.setAttribute('fill', '#147D73');
        els.detectionOverlay.appendChild(pill);

        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('data-layer', 'track');
        text.setAttribute('x', (tx + 8).toFixed(1));
        text.setAttribute('y', Math.max(17, ty - 12).toFixed(1));
        text.setAttribute('fill', '#FFFFFF');
        text.setAttribute('font-size', '14');
        text.setAttribute('font-weight', '600');
        text.textContent = trk.tempLabel;
        els.detectionOverlay.appendChild(text);
      }
    }
  }

  function isProhibitedDetectionLabel(label) {
    const norm = String(label || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (!norm || PROHIBITED_LABELS.has(norm)) return true;
    for (const blocked of PROHIBITED_LABELS) {
      if (norm.startsWith(`${blocked}_`) || norm.endsWith(`_${blocked}`)) return true;
    }
    return false;
  }

  function renderDetections(detections) {
    if (!els.detectionOverlay) return;
    // Only clear detection layer so track and hand SVG layers remain intact
    els.detectionOverlay.querySelectorAll('[data-layer="detection"]').forEach((el) => el.remove());
    lastDetections = Array.isArray(detections) ? detections : [];
    const showPerson = els.togglePersonOverlay ? els.togglePersonOverlay.checked : true;
    const showObjects = els.toggleObjectOverlay ? els.toggleObjectOverlay.checked : true;
    const minConf = els.confidenceSlider ? Number(els.confidenceSlider.value) : 0.5;

    for (const det of lastDetections) {
      if (!det || typeof det.classLabel !== 'string' || !det.box) continue;
      if (isProhibitedDetectionLabel(det.classLabel)) continue;
      const cls = det.classLabel.trim().toLowerCase();
      if (cls === 'person' ? !showPerson : !showObjects) continue;
      if (typeof det.confidence !== 'number' || det.confidence < minConf) continue;

      const x = Math.max(0, Math.min(1, det.box.x)) * 1000;
      const y = Math.max(0, Math.min(1, det.box.y)) * 1000;
      const w = Math.max(0, Math.min(1, det.box.w)) * 1000;
      const h = Math.max(0, Math.min(1, det.box.h)) * 1000;
      const stroke = cls === 'person' ? '#147D73' : '#5C8DB8';

      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('data-layer', 'detection');
      rect.setAttribute('x', x.toFixed(1));
      rect.setAttribute('y', y.toFixed(1));
      rect.setAttribute('width', w.toFixed(1));
      rect.setAttribute('height', h.toFixed(1));
      rect.setAttribute('fill', 'none');
      rect.setAttribute('stroke', stroke);
      rect.setAttribute('stroke-width', '3');
      rect.setAttribute('rx', '6');
      els.detectionOverlay.appendChild(rect);

      const label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('data-layer', 'detection');
      label.setAttribute('x', (x + 6).toFixed(1));
      label.setAttribute('y', Math.max(18, y - 6).toFixed(1));
      label.setAttribute('fill', '#FFFFFF');
      label.setAttribute('font-size', '18');
      label.setAttribute('font-weight', '600');
      label.textContent = `${cls} ${(det.confidence * 100).toFixed(0)}%`;
      els.detectionOverlay.appendChild(label);
    }
  }

  function releaseMedia(reason, nextState = 'STOPPED') {
    stopSamplingLoop();
    clearDetectionOverlay();
    if (activeStream) {
      for (const track of activeStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      activeStream = null;
    }
    els.video.pause();
    els.video.srcObject = null;
    els.video.removeAttribute('src');
    els.video.load();
    resetMetrics();
    setUiState(nextState, 'No source active');
    appendLog(`${nextState}: ${reason}`);
  }

  async function refreshDevices() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      const prev = els.deviceSelect.value;
      els.deviceSelect.innerHTML = '';

      const def = document.createElement('option');
      def.value = '';
      def.textContent = videoInputs.length > 0 ? 'Default browser camera' : 'No video cameras detected';
      els.deviceSelect.appendChild(def);

      videoInputs.forEach((d, idx) => {
        const opt = document.createElement('option');
        opt.value = d.deviceId;
        opt.textContent = d.label && d.label.trim() ? d.label.trim() : `Camera ${idx + 1}`;
        els.deviceSelect.appendChild(opt);
      });

      if (prev && videoInputs.some((d) => d.deviceId === prev)) {
        els.deviceSelect.value = prev;
      }
      appendLog(`Enumerated ${videoInputs.length} video input device(s).`);
    } catch (err) {
      appendLog(`Device enumeration error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  function parseSelectedOptions() {
    const [wStr, hStr] = els.resolutionSelect.value.split('x');
    return {
      deviceId: els.deviceSelect.value || undefined,
      width: Number(wStr) || 1280,
      height: Number(hStr) || 720,
      frameRate: Number(els.fpsSelect.value) || 30,
    };
  }

  function buildConstraints(opts) {
    const video = {
      width: { ideal: opts.width },
      height: { ideal: opts.height },
      frameRate: { ideal: opts.frameRate },
    };
    if (opts.deviceId) {
      video.deviceId = { exact: opts.deviceId };
    }
    return { video, audio: false };
  }

  async function startLiveCamera(overrideOptions) {
    clearError();
    releaseMedia('preparing live camera', 'IDLE');

    const opts = overrideOptions || parseSelectedOptions();
    lastMode = 'live';
    lastOptions = opts;

    if (!window.isSecureContext) {
      setUiState('INSECURE_CONTEXT', 'Blocked');
      showError('Insecure Context', 'Open UVI on https:// or http://127.0.0.1 / localhost to enable camera access.');
      appendLog('Blocked: insecure context.');
      return;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setUiState('UNSUPPORTED', 'Unsupported');
      showError('Browser Unsupported', 'navigator.mediaDevices.getUserMedia() is unavailable. Use the synthetic replay clip instead.');
      appendLog('Blocked: getUserMedia unavailable.');
      return;
    }

    setUiState('REQUESTING_PERMISSION', 'Waiting for permission');
    appendLog('Requesting explicit browser camera permission...');

    let stream;
    let fallbackUsed = false;
    try {
      stream = await navigator.mediaDevices.getUserMedia(buildConstraints(opts));
    } catch (err) {
      if (err && err.name === 'OverconstrainedError') {
        try {
          fallbackUsed = true;
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (retryErr) {
          handleCameraError(retryErr);
          return;
        }
      } else {
        handleCameraError(err);
        return;
      }
    }

    const track = stream.getVideoTracks()[0];
    if (!track) {
      stream.getTracks().forEach((t) => t.stop());
      setUiState('ERROR', 'No video track');
      showError('No Video Track', 'The browser returned a stream with zero video tracks.');
      return;
    }

    activeStream = stream;
    els.video.srcObject = stream;
    els.video.loop = false;
    await els.video.play();

    track.addEventListener('ended', () => {
      if (activeStream === stream) {
        releaseMedia('track ended unexpectedly', 'DEVICE_LOST');
        showError('Camera Disconnected', 'The active camera stream ended. Click Reconnect or pick another device.');
      }
    });

    const settings = track.getSettings ? track.getSettings() : {};
    const w = settings.width || els.video.videoWidth || null;
    const h = settings.height || els.video.videoHeight || null;
    const fps = typeof settings.frameRate === 'number' ? settings.frameRate : null;

    els.metricRes.textContent = w && h ? `${w} × ${h}` : '—';
    els.metricNegFps.textContent = fps ? `${fps.toFixed(1)}` : '—';
    els.stageOverlayMetrics.textContent = `${w || '—'} × ${h || '—'} · ${fps ? fps.toFixed(0) : '—'} FPS`;

    setUiState('LIVE', track.label || 'Live Browser Camera');
    startSamplingLoop();
    await refreshDevices();
    appendLog(`Live camera active${fallbackUsed ? ' (default fallback constraints)' : ''}: ${w || '?'}×${h || '?'}.`);
  }

  function handleCameraError(err) {
    const name = err && err.name ? err.name : 'UnknownError';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      setUiState('PERMISSION_DENIED', 'Permission denied');
      showError('Camera Permission Denied', 'Allow camera access in your browser site settings, then click Reconnect.');
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      setUiState('DEVICE_LOST', 'No device found');
      showError('No Camera Found', 'Connect a webcam or load the synthetic replay clip to test capture controls.');
    } else if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
      setUiState('BUSY', 'Camera busy');
      showError('Camera Already In Use', 'Close other apps or tabs using this camera, then click Reconnect.');
    } else {
      setUiState('ERROR', 'Error');
      showError('Camera Error', `${name}: ${err && err.message ? err.message : String(err)}`);
    }
    appendLog(`Camera error (${name}).`);
  }

  async function startReplayClip() {
    clearError();
    releaseMedia('switching to replay clip', 'IDLE');

    lastMode = 'replay';
    lastOptions = null;

    els.video.srcObject = null;
    els.video.src = REPLAY_CLIP_URL;
    els.video.loop = true;

    try {
      await els.video.play();
    } catch (err) {
      setUiState('ERROR', 'Replay failed');
      showError('Replay Load Failed', err instanceof Error ? err.message : String(err));
      appendLog('Failed to start synthetic replay clip.');
      return;
    }

    const w = els.video.videoWidth || 1280;
    const h = els.video.videoHeight || 720;
    els.metricRes.textContent = `${w} × ${h}`;
    els.metricNegFps.textContent = '30.0 (clip)';
    els.stageOverlayMetrics.textContent = `${w} × ${h} · REPLAY`;

    setUiState('REPLAY_ACTIVE', 'Synthetic Test Clip (Not LIVE)');
    startSamplingLoop();
    appendLog('Synthetic replay clip started (marked REPLAY, never LIVE).');
  }

  let selectedEventId = null;

  function renderEventDetailEmpty(message) {
    if (!els.eventDetailPanel) return;
    els.eventDetailPanel.textContent = message;
  }

  function appendDetailRow(parent, label, value) {
    const row = document.createElement('div');
    row.className = 'event-detail-row';
    const k = document.createElement('span');
    k.className = 'event-detail-key';
    k.textContent = label;
    const v = document.createElement('span');
    v.textContent = value;
    row.appendChild(k);
    row.appendChild(v);
    parent.appendChild(row);
  }

  async function selectEventDetail(eventId) {
    selectedEventId = eventId;
    if (!els.eventDetailPanel) return;
    try {
      const res = await fetch(`${EVENTS_URL}/${encodeURIComponent(eventId)}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const ev = data.event;
      if (!ev) {
        renderEventDetailEmpty('Event not found.');
        return;
      }
      els.eventDetailPanel.textContent = '';
      appendDetailRow(els.eventDetailPanel, 'event_id', ev.id);
      appendDetailRow(els.eventDetailPanel, 'lifecycle_state', ev.lifecycle_state);
      appendDetailRow(els.eventDetailPanel, 'session_id', ev.session_id);
      appendDetailRow(els.eventDetailPanel, 'category', ev.category);
      appendDetailRow(els.eventDetailPanel, 'started_at_utc', ev.started_at_utc);
      if (ev.confirmed_at_utc) {
        appendDetailRow(els.eventDetailPanel, 'confirmed_at_utc', ev.confirmed_at_utc);
      }

      const evHeading = document.createElement('div');
      evHeading.className = 'event-detail-key';
      evHeading.textContent = `Immutable evidence (${Array.isArray(ev.evidence) ? ev.evidence.length : 0})`;
      els.eventDetailPanel.appendChild(evHeading);

      for (const ref of Array.isArray(ev.evidence) ? ev.evidence : []) {
        const box = document.createElement('div');
        box.className = 'event-evidence-item';
        const line1 = document.createElement('div');
        line1.textContent = `frames ${ref.frame_id_start}..${ref.frame_id_end} · ${ref.module_id}`;
        const line2 = document.createElement('div');
        line2.className = 'event-row-meta';
        line2.textContent = `model ${ref.model_version} · ${ref.created_at_utc}`;
        box.appendChild(line1);
        box.appendChild(line2);
        els.eventDetailPanel.appendChild(box);
      }
    } catch {
      renderEventDetailEmpty('Unable to load event provenance while runtime is unreachable.');
    }
  }

  async function refreshEvents() {
    if (!els.eventsList || !els.eventsCountPill) return;
    const params = new URLSearchParams();
    if (els.eventStateFilter && els.eventStateFilter.value) params.set('state', els.eventStateFilter.value);
    if (els.eventCategoryFilter && els.eventCategoryFilter.value) params.set('category', els.eventCategoryFilter.value);
    if (els.eventSearchInput && els.eventSearchInput.value.trim()) params.set('search', els.eventSearchInput.value.trim());

    try {
      const qs = params.toString();
      const res = await fetch(qs ? `${EVENTS_URL}?${qs}` : EVENTS_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const events = Array.isArray(data.events) ? data.events : [];
      const confirmedCount = events.filter((e) => e.lifecycle_state === 'CONFIRMED').length;
      els.eventsCountPill.textContent = `${confirmedCount} Confirmed`;
      els.eventsCountPill.className = confirmedCount > 0 ? 'pill pill-privacy' : 'pill pill-idle';

      els.eventsList.textContent = '';
      if (events.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'events-empty';
        empty.textContent = 'No confirmed events yet. Transient detections require multi-frame confirmation before appearing as confirmed events.';
        els.eventsList.appendChild(empty);
        return;
      }

      for (const ev of events) {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = ev.id === selectedEventId ? 'event-row selected' : 'event-row';

        const top = document.createElement('div');
        top.className = 'event-row-top';
        const summary = document.createElement('span');
        summary.className = 'event-row-summary';
        summary.textContent = ev.summary || ev.event_type;
        const badge = document.createElement('span');
        const stateSlug = String(ev.lifecycle_state || 'detected').toLowerCase();
        badge.className = `event-state-badge state-${stateSlug}`;
        badge.textContent = ev.lifecycle_state;
        top.appendChild(summary);
        top.appendChild(badge);

        const meta = document.createElement('div');
        meta.className = 'event-row-meta';
        meta.textContent = `${ev.category} · ${ev.evidence_count ?? 0} evidence · ${String(ev.started_at_utc || '').slice(11, 19)}`;

        btn.appendChild(top);
        btn.appendChild(meta);
        btn.addEventListener('click', () => {
          void selectEventDetail(ev.id).then(() => {
            els.eventsList.querySelectorAll('.event-row').forEach((n) => n.classList.remove('selected'));
            btn.classList.add('selected');
          });
        });
        li.appendChild(btn);
        els.eventsList.appendChild(li);
      }
    } catch {
      // keep existing honest empty state when runtime is offline
    }
  }

  async function askAiCompanion(questionText) {
    if (!els.aiResponseBox) return;
    const question = String(questionText ?? (els.aiQuestionInput ? els.aiQuestionInput.value : '')).trim();
    if (!question) {
      els.aiResponseBox.textContent = 'Enter a question about confirmed events or visible tracks.';
      return;
    }
    const token = els.aiTokenInput ? els.aiTokenInput.value.trim() : '';
    if (!token) {
      els.aiResponseBox.textContent = 'Enter your local runtime pairing token (x-uvi-token) above. It stays in memory only and is never stored.';
      return;
    }
    els.aiResponseBox.textContent = 'Querying local AI Companion…';
    try {
      const res = await fetch(AI_ASK_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-uvi-token': token,
        },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) {
        els.aiResponseBox.textContent = data && data.error ? `Error: ${data.error}` : `Request failed (HTTP ${res.status}).`;
        return;
      }
      const c = data.commentary || {};
      els.aiResponseBox.textContent = '';

      const badge = document.createElement('span');
      badge.className = 'ai-badge';
      badge.textContent = data.vlmUsed
        ? `AI Interpretation · Local VLM (${c.modelId || 'local'})`
        : 'AI Interpretation · Evidence Only';
      els.aiResponseBox.appendChild(badge);

      const factsTitle = document.createElement('div');
      factsTitle.className = 'ai-section-title';
      factsTitle.textContent = c.abstained ? 'Abstained' : 'Observed facts';
      els.aiResponseBox.appendChild(factsTitle);

      if (Array.isArray(c.observedFacts) && c.observedFacts.length > 0) {
        for (const fact of c.observedFacts) {
          const line = document.createElement('div');
          line.textContent = `• ${fact}`;
          els.aiResponseBox.appendChild(line);
        }
      } else {
        const none = document.createElement('div');
        none.textContent = 'No grounded facts returned for this query.';
        els.aiResponseBox.appendChild(none);
      }

      if (Array.isArray(c.evidenceRefs) && c.evidenceRefs.length > 0) {
        const refsTitle = document.createElement('div');
        refsTitle.className = 'ai-section-title';
        refsTitle.textContent = 'Evidence references';
        els.aiResponseBox.appendChild(refsTitle);
        const refsWrap = document.createElement('div');
        refsWrap.className = 'ai-refs';
        for (const refId of c.evidenceRefs) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'ai-ref-chip';
          chip.textContent = refId;
          if (String(refId).startsWith('evt_')) {
            chip.addEventListener('click', () => void selectEventDetail(refId));
          }
          refsWrap.appendChild(chip);
        }
        els.aiResponseBox.appendChild(refsWrap);
      }

      const uncTitle = document.createElement('div');
      uncTitle.className = 'ai-section-title';
      uncTitle.textContent = 'Uncertainty & limits';
      els.aiResponseBox.appendChild(uncTitle);
      const uncBody = document.createElement('div');
      uncBody.textContent = c.uncertainty || 'Identity, emotion, and intent cannot be inferred.';
      els.aiResponseBox.appendChild(uncBody);
    } catch {
      els.aiResponseBox.textContent = 'Local runtime unreachable at http://127.0.0.1:4310.';
    }
  }

  async function refreshExperiencesAndAutomations() {
    if (els.experiencesList && els.experiencesCountPill) {
      try {
        const res = await fetch(EXPERIENCES_URL, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const catalog = Array.isArray(data.catalog) ? data.catalog : [];
          const states = Array.isArray(data.states) ? data.states : [];
          const stateMap = new Map(states.map((s) => [s.id, s]));
          const activeCount = states.filter((s) => s.active).length;
          els.experiencesCountPill.textContent = `${activeCount} Active`;
          els.experiencesCountPill.className = activeCount > 0 ? 'pill pill-privacy' : 'pill pill-idle';
          els.experiencesList.textContent = '';
          for (const item of catalog) {
            const st = stateMap.get(item.id) || { active: false, score: 0, triggerCount: 0 };
            const li = document.createElement('li');
            li.className = 'event-evidence-item';
            const top = document.createElement('div');
            top.className = 'event-row-top';
            const name = document.createElement('span');
            name.className = 'event-row-summary';
            name.textContent = item.name;
            const badge = document.createElement('span');
            badge.className = st.active ? 'event-state-badge state-confirmed' : 'event-state-badge state-expired';
            badge.textContent = st.active ? 'ACTIVE' : 'OFF';
            top.appendChild(name);
            top.appendChild(badge);
            const meta = document.createElement('div');
            meta.className = 'event-row-meta';
            meta.textContent = `${item.category} · score ${st.score} · triggers ${st.triggerCount} · opt-in`;
            li.appendChild(top);
            li.appendChild(meta);
            els.experiencesList.appendChild(li);
          }
        }
      } catch {
        // leave honest offline default
      }
    }

    if (els.automationsList && els.automationsCountPill) {
      try {
        const res = await fetch(AUTOMATIONS_URL, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const rules = Array.isArray(data.rules) ? data.rules : [];
          const enabledCount = rules.filter((r) => r.enabled).length;
          els.automationsCountPill.textContent = `${enabledCount} Enabled`;
          els.automationsCountPill.className = enabledCount > 0 ? 'pill pill-privacy' : 'pill pill-idle';
          els.automationsList.textContent = '';
          if (rules.length === 0) {
            const li = document.createElement('li');
            li.className = 'events-empty';
            li.textContent = 'No automation rules configured yet.';
            els.automationsList.appendChild(li);
          } else {
            for (const r of rules) {
              const li = document.createElement('li');
              li.className = 'event-evidence-item';
              const top = document.createElement('div');
              top.className = 'event-row-top';
              const name = document.createElement('span');
              name.className = 'event-row-summary';
              name.textContent = r.name;
              const badge = document.createElement('span');
              badge.className = r.enabled ? 'event-state-badge state-confirmed' : 'event-state-badge state-expired';
              badge.textContent = r.enabled ? 'ENABLED' : 'DISABLED';
              top.appendChild(name);
              top.appendChild(badge);
              const meta = document.createElement('div');
              meta.className = 'event-row-meta';
              meta.textContent = `${r.triggerEventType} → ${r.actionType} · ${r.cooldownMs}ms`;
              li.appendChild(top);
              li.appendChild(meta);
              els.automationsList.appendChild(li);
            }
          }
        }
      } catch {
        // leave honest offline default
      }
    }

    if (els.executionsList) {
      try {
        const res = await fetch(AUTOMATION_EXECUTIONS_URL, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          const execs = Array.isArray(data.executions) ? data.executions : [];
          els.executionsList.textContent = '';
          if (execs.length === 0) {
            const li = document.createElement('li');
            li.className = 'events-empty';
            li.textContent = 'No executions recorded yet.';
            els.executionsList.appendChild(li);
          } else {
            for (const ex of execs.slice(0, 10)) {
              const li = document.createElement('li');
              li.className = 'event-evidence-item';
              const row = document.createElement('div');
              row.className = 'event-row-meta';
              row.textContent = `${ex.status} · ${ex.detail || ''} (${String(ex.executed_at_utc || '').slice(11, 19)})`;
              li.appendChild(row);
              els.executionsList.appendChild(li);
            }
          }
        }
      } catch {
        // leave honest offline default
      }
    }
  }

  async function refreshAnalytics() {
    if (!els.analyticsSamplePill || !els.analyticsBreakdownList) return;
    try {
      const res = await fetch(ANALYTICS_SUMMARY_URL, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const report = data && data.report ? data.report : null;
      if (!report) return;
      els.analyticsSamplePill.textContent = `Sample: ${report.sampleSize}`;
      els.analyticsSamplePill.className = report.sampleSize > 0 ? 'pill pill-privacy' : 'pill pill-idle';
      if (els.analyticsConfirmed) els.analyticsConfirmed.textContent = String(report.confirmedCount);
      if (els.analyticsCoverage) {
        els.analyticsCoverage.textContent =
          report.totalEventsInScope > 0 ? `${Math.round(report.coverageRatio * 100)}%` : '—';
      }
      const cats = Array.isArray(report.byCategory) ? report.byCategory : [];
      const zones = Array.isArray(report.byZone) ? report.byZone : [];
      if (els.analyticsCategories) els.analyticsCategories.textContent = String(cats.length);
      if (els.analyticsZones) els.analyticsZones.textContent = String(zones.length);

      els.analyticsBreakdownList.textContent = '';
      if (cats.length === 0 && zones.length === 0) {
        const li = document.createElement('li');
        li.className = 'events-empty';
        li.textContent = 'No validated analytics data yet.';
        els.analyticsBreakdownList.appendChild(li);
        return;
      }
      for (const c of cats) {
        const li = document.createElement('li');
        li.className = 'event-evidence-item';
        const row = document.createElement('div');
        row.className = 'event-row-meta';
        row.textContent = `category: ${c.category} · ${c.confirmedCount} confirmed${
          c.avgDurationMs !== null ? ` · avg ${c.avgDurationMs}ms` : ''
        }`;
        li.appendChild(row);
        els.analyticsBreakdownList.appendChild(li);
      }
      for (const z of zones) {
        const li = document.createElement('li');
        li.className = 'event-evidence-item';
        const row = document.createElement('div');
        row.className = 'event-row-meta';
        row.textContent = `zone: ${z.zoneName} · ${z.confirmedCount} confirmed`;
        li.appendChild(row);
        els.analyticsBreakdownList.appendChild(li);
      }
    } catch {
      // preserve honest empty state when offline
    }
  }

  async function refreshMultiCamera() {
    if (!els.multiCamStatusPill || !els.rtspStatusPill || !els.multiCamSlotsList) return;
    try {
      const res = await fetch(MULTI_CAMERA_STATUS_URL, { cache: 'no-store' });
      if (!res.ok) return;
      const snap = await res.json();
      els.multiCamStatusPill.textContent = snap.multiCameraEnabled
        ? `Multi-Camera On (max ${snap.maxConcurrentCameras})`
        : 'Phase-Gated · Single Camera';
      els.multiCamStatusPill.className = snap.multiCameraEnabled ? 'pill pill-privacy' : 'pill pill-warning';
      els.rtspStatusPill.textContent = snap.rtspEnabled ? 'RTSP Gate: Enabled (No Decoder)' : 'RTSP Gate: Disabled';
      els.rtspStatusPill.className = snap.rtspEnabled ? 'pill pill-warning' : 'pill pill-idle';

      const slots = Array.isArray(snap.slots) ? snap.slots : [];
      els.multiCamSlotsList.textContent = '';
      if (slots.length === 0) {
        const li = document.createElement('li');
        li.className = 'events-empty';
        li.textContent = 'No concurrent sessions active. Single-camera mode active by default.';
        els.multiCamSlotsList.appendChild(li);
        return;
      }
      for (const s of slots) {
        const li = document.createElement('li');
        li.className = 'event-evidence-item';
        const row = document.createElement('div');
        row.className = 'event-row-meta';
        row.textContent = `${s.sourceId} · ${s.adapterType} · ${s.state} · isolated (no re-ID)`;
        li.appendChild(row);
        els.multiCamSlotsList.appendChild(li);
      }
    } catch {
      // preserve honest offline default
    }
  }

  async function refreshPrivacyPolicy() {
    if (!els.privacyPolicyText) return;
    try {
      const res = await fetch(PRIVACY_URL, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const p = data && data.policy ? data.policy : null;
      if (!p) return;
      els.privacyPolicyText.textContent = `Events: ${p.event_retention_days} days · Snapshots: ${p.snapshot_retention_days} days · Logs: ${p.log_retention_days} days`;
      if (els.privacyStoragePill) {
        els.privacyStoragePill.textContent = p.raw_media_storage_enabled ? 'Raw Video: Opt-In' : 'Raw Video: Never Saved';
      }
    } catch {
      // keep default text when offline
    }
  }

  async function runPrivacyAction(url, bodyObj, confirmText) {
    if (!els.privacyStatusMsg) return;
    const token = els.aiTokenInput ? els.aiTokenInput.value.trim() : '';
    if (!token) {
      els.privacyStatusMsg.textContent = 'Enter your local pairing token (x-uvi-token) in the AI Companion panel first.';
      return;
    }
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-uvi-token': token },
        body: JSON.stringify(bodyObj),
      });
      const data = await res.json();
      if (!res.ok) {
        els.privacyStatusMsg.textContent = data && data.error ? `Error: ${data.error}` : `Failed (HTTP ${res.status}).`;
        return;
      }
      els.privacyStatusMsg.textContent = data.wiped
        ? `Local wipe completed (${data.tablesCleared} tables cleared).`
        : data.applied
          ? `Retention applied (events: ${data.deletedEvents}, snapshots: ${data.deletedSnapshots}, logs: ${data.deletedAuditLogs}).`
          : `Selective delete completed (${data.totalDeleted} row(s) deleted).`;
      await refreshEvents();
      await refreshAnalytics();
    } catch {
      els.privacyStatusMsg.textContent = 'Local runtime unreachable at http://127.0.0.1:4310.';
    }
  }

  async function pollRuntimeHealth() {
    try {
      const res = await fetch(RUNTIME_HEALTH_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const h = await res.json();
      els.runtimePill.className = 'pill pill-privacy';
      els.runtimePill.textContent = 'Gateway Ready · Loopback';
      els.sidebarRuntimeDot.className = 'dot ready';
      els.sidebarRuntimeText.textContent = 'Runtime Ready · 127.0.0.1';
      els.runtimeDetail.textContent =
        `Local gateway connected (contract v${h.contractVersion}, phase ${h.phase}) · profile: ${h.activeProfile || activeProfileId} · rawVideoStored: ${h.rawVideoStored}`;
    } catch {
      els.runtimePill.className = 'pill pill-offline';
      els.runtimePill.textContent = 'Runtime Offline';
      els.sidebarRuntimeDot.className = 'dot';
      els.sidebarRuntimeText.textContent = 'Runtime Offline (camera still local)';
      els.runtimeDetail.textContent =
        'Local runtime is not running at http://127.0.0.1:4310. Browser camera capture works standalone; start gateway with: bun run start:runtime';
    }

    try {
      const detRes = await fetch(DETECTIONS_STATUS_URL, { cache: 'no-store' });
      if (!detRes.ok) throw new Error(`HTTP ${detRes.status}`);
      const det = await detRes.json();
      if (det.modelLoaded) {
        els.detectorStatusPill.className = 'pill pill-privacy';
        els.detectorStatusPill.textContent = `Detector Ready (${det.approvedModelsCount})`;
        els.detectorNote.textContent = det.reason || 'Approved local detection model ready.';
      } else {
        els.detectorStatusPill.className = 'pill pill-warning';
        els.detectorStatusPill.textContent = 'Model Unavailable · No Approved Weights';
        els.detectorNote.textContent =
          det.reason || 'No approved detection model installed — overlay remains empty; zero fabricated detections.';
      }
    } catch {
      els.detectorStatusPill.className = 'pill pill-warning';
      els.detectorStatusPill.textContent = 'Model Unavailable · Runtime Offline';
      els.detectorNote.textContent =
        'No approved detection model installed — overlay remains empty; zero fabricated detections.';
    }

    try {
      const zRes = await fetch(ZONES_URL, { cache: 'no-store' });
      if (zRes.ok) {
        const zd = await zRes.json();
        if (Array.isArray(zd.zones)) renderZones(zd.zones);
      }
    } catch {
      // keep existing zones clean when offline
    }

    await refreshEvents();
    await refreshExperiencesAndAutomations();
    await refreshAnalytics();
    await refreshMultiCamera();
    await refreshPrivacyPolicy();

    if (els.aiStatusPill) {
      try {
        const aiRes = await fetch(AI_STATUS_URL, { cache: 'no-store' });
        if (!aiRes.ok) throw new Error(`HTTP ${aiRes.status}`);
        const aiData = await aiRes.json();
        const st = aiData && aiData.status ? aiData.status : {};
        if (st.vlmStatus === 'READY') {
          els.aiStatusPill.className = 'pill pill-privacy';
          els.aiStatusPill.textContent = 'VLM Ready (Local)';
        } else if (st.vlmStatus === 'NO_LOCAL_MODEL') {
          els.aiStatusPill.className = 'pill pill-warning';
          els.aiStatusPill.textContent = 'No Local Model · Evidence Only';
        } else {
          els.aiStatusPill.className = 'pill pill-warning';
          els.aiStatusPill.textContent = 'VLM Offline · Evidence Only';
        }
      } catch {
        els.aiStatusPill.className = 'pill pill-offline';
        els.aiStatusPill.textContent = 'Runtime Offline';
      }
    }
  }

  // Bind UI controls
  els.startLiveBtn.addEventListener('click', () => void startLiveCamera());
  els.emptyStartBtn.addEventListener('click', () => void startLiveCamera());
  els.loadReplayBtn.addEventListener('click', () => void startReplayClip());
  els.emptyReplayBtn.addEventListener('click', () => void startReplayClip());
  els.refreshDevicesBtn.addEventListener('click', () => void refreshDevices());
  els.togglePersonOverlay.addEventListener('change', () => renderDetections(lastDetections));
  els.toggleObjectOverlay.addEventListener('change', () => renderDetections(lastDetections));
  els.toggleTrajectoryOverlay.addEventListener('change', () => renderTracks(lastTracks));
  els.toggleHandOverlay.addEventListener('change', () => renderHands(lastHands));
  els.togglePoseOverlay.addEventListener('change', () => renderPose(lastPoses));
  els.toggleZoneOverlay.addEventListener('change', () => renderZones(lastZones));
  els.toggleProximityOverlay.addEventListener('change', () => renderProximities(lastProximities));
  els.confidenceSlider.addEventListener('input', () => {
    els.confidenceValue.textContent = Number(els.confidenceSlider.value).toFixed(2);
    renderDetections(lastDetections);
  });
  els.profileSelect.addEventListener('change', () => applyProfile(els.profileSelect.value, 'user selection'));
  els.switchLowResourceBtn.addEventListener('click', () => {
    updateOverloadUi(false, null);
    applyProfile('low-resource', 'overload recovery button');
    setUiState(currentState);
  });
  els.stopBtn.addEventListener('click', () => releaseMedia('user clicked Stop Camera', 'STOPPED'));
  els.stopAllBtn.addEventListener('click', () => {
    clearError();
    releaseMedia('user clicked Stop All', 'STOPPED');
  });
  els.reconnectBtn.addEventListener('click', () => {
    if (lastMode === 'replay') {
      void startReplayClip();
    } else if (lastMode === 'live') {
      void startLiveCamera(lastOptions || parseSelectedOptions());
    }
  });
  els.deviceSelect.addEventListener('change', () => {
    if (currentState === 'LIVE') {
      void startLiveCamera(parseSelectedOptions());
    }
  });
  els.aspectBtn.addEventListener('click', () => {
    coverMode = !coverMode;
    els.videoStage.classList.toggle('fit-cover', coverMode);
    els.aspectBtn.textContent = coverMode ? 'Aspect: Cover' : 'Aspect: Contain';
    els.aspectBtn.setAttribute('aria-pressed', String(coverMode));
  });
  els.fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      els.videoStage.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  els.clearLogBtn.addEventListener('click', () => {
    els.lifecycleLog.innerHTML = '';
    appendLog('Log cleared.');
  });
  els.eventStateFilter?.addEventListener('change', () => void refreshEvents());
  els.eventCategoryFilter?.addEventListener('change', () => void refreshEvents());
  els.eventSearchInput?.addEventListener('input', () => void refreshEvents());
  els.applyRetentionBtn?.addEventListener('click', () => void runPrivacyAction(PRIVACY_RETENTION_APPLY_URL, {}, 'Apply configured retention cutoffs and prune expired local records?'));
  els.deleteEventsBtn?.addEventListener('click', () => void runPrivacyAction(PRIVACY_DELETE_URL, { scopes: ['events'], confirm: 'DELETE_SELECTED' }, 'Delete all local event records and evidence? This cannot be undone.'));
  els.wipeAllBtn?.addEventListener('click', () => void runPrivacyAction(PRIVACY_WIPE_URL, { confirm: 'WIPE_ALL_LOCAL_DATA' }, 'Wipe ALL local UVI operational data? This cannot be undone.'));
  els.aiAskBtn?.addEventListener('click', () => void askAiCompanion());
  els.aiQuestionInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') void askAiCompanion();
  });
  document.querySelectorAll('.ai-prompt-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.getAttribute('data-prompt') || '';
      if (els.aiQuestionInput) els.aiQuestionInput.value = p;
      void askAiCompanion(p);
    });
  });

  // Safe lifecycle teardown on tab hide / unload
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (currentState === 'LIVE' || currentState === 'REPLAY_ACTIVE')) {
      releaseMedia('tab hidden — tracks released for privacy', 'STOPPED');
    }
  });
  window.addEventListener('beforeunload', () => {
    if (currentState === 'LIVE' || currentState === 'REPLAY_ACTIVE') {
      releaseMedia('page unload', 'STOPPED');
    }
  });

  if (navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === 'function') {
    navigator.mediaDevices.addEventListener('devicechange', () => {
      void refreshDevices();
    });
  }

  // Initial read-only checks (NEVER starts camera automatically)
  setUiState('IDLE', 'No source active');
  resetMetrics();
  void refreshDevices();
  void pollRuntimeHealth();
  setInterval(() => void pollRuntimeHealth(), 10000);
})();

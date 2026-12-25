(() => {
  'use strict';

  const REPLAY_CLIP_URL = '/fixtures/synthetic_test_clip.mp4';
  const RUNTIME_HEALTH_URL = 'http://127.0.0.1:4310/api/v1/health';
  const SAMPLE_INTERVAL_MS = 100; // Bounded 10 Hz offscreen sampling loop

  const els = {
    videoStage: document.getElementById('videoStage'),
    video: document.getElementById('cameraVideo'),
    canvas: document.getElementById('samplingCanvas'),
    stageStateBadge: document.getElementById('stageStateBadge'),
    stageStateDot: document.getElementById('stageStateDot'),
    stageStateLabel: document.getElementById('stageStateLabel'),
    sourceLabelChip: document.getElementById('sourceLabelChip'),
    stageOverlayBadge: document.getElementById('stageOverlayBadge'),
    stageOverlayMetrics: document.getElementById('stageOverlayMetrics'),
    errorAlert: document.getElementById('errorAlert'),
    errorTitle: document.getElementById('errorTitle'),
    errorBody: document.getElementById('errorBody'),
    deviceSelect: document.getElementById('deviceSelect'),
    resolutionSelect: document.getElementById('resolutionSelect'),
    fpsSelect: document.getElementById('fpsSelect'),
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
    metricFrames: document.getElementById('metricFrames'),
    metricSourceType: document.getElementById('metricSourceType'),
  };

  const ctx = els.canvas.getContext('2d', { willReadFrequently: false });

  let currentState = 'IDLE';
  let activeStream = null;
  let lastMode = null; // 'live' | 'replay' | null
  let lastOptions = null;
  let samplingTimer = null;
  let sampledFrames = 0;
  let sampleWindowStart = 0;
  let sampleWindowCount = 0;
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

  function resetMetrics() {
    sampledFrames = 0;
    sampleWindowStart = 0;
    sampleWindowCount = 0;
    els.metricRes.textContent = '—';
    els.metricNegFps.textContent = '—';
    els.metricSampleFps.textContent = '—';
    els.metricLatency.textContent = '—';
    els.metricFrames.textContent = '0';
    els.metricSourceType.textContent = '—';
    els.stageOverlayMetrics.textContent = '— × — · — FPS';
  }

  function setUiState(nextState, sourceLabel) {
    currentState = nextState;

    const map = {
      IDLE: { pill: 'pill pill-idle', dot: 'dot', label: 'IDLE · Camera Off', overlay: 'No Active Feed' },
      REQUESTING_PERMISSION: { pill: 'pill pill-warning', dot: 'dot', label: 'REQUESTING PERMISSION', overlay: 'Awaiting Permission' },
      LIVE: { pill: 'pill pill-live', dot: 'dot live', label: 'LIVE · Webcam Active', overlay: 'LIVE CAMERA' },
      REPLAY_ACTIVE: { pill: 'pill pill-replay', dot: 'dot replay', label: 'REPLAY · Not LIVE', overlay: 'REPLAY · Not LIVE' },
      STOPPED: { pill: 'pill pill-stopped', dot: 'dot', label: 'STOPPED · Tracks Released', overlay: 'Stopped' },
      PERMISSION_DENIED: { pill: 'pill pill-error', dot: 'dot error', label: 'PERMISSION DENIED', overlay: 'Permission Denied' },
      DEVICE_LOST: { pill: 'pill pill-error', dot: 'dot error', label: 'DEVICE LOST', overlay: 'Device Lost' },
      BUSY: { pill: 'pill pill-error', dot: 'dot error', label: 'DEVICE BUSY', overlay: 'Camera Busy' },
      INSECURE_CONTEXT: { pill: 'pill pill-error', dot: 'dot error', label: 'INSECURE CONTEXT', overlay: 'HTTPS / Loopback Required' },
      UNSUPPORTED: { pill: 'pill pill-error', dot: 'dot error', label: 'UNSUPPORTED BROWSER', overlay: 'Unsupported' },
      ERROR: { pill: 'pill pill-error', dot: 'dot error', label: 'ERROR', overlay: 'Capture Error' },
    };

    const meta = map[nextState] || map.ERROR;
    els.stageStateBadge.className = meta.pill;
    els.stageStateDot.className = meta.dot;
    els.stageStateLabel.textContent = meta.label;
    els.stageOverlayBadge.textContent = meta.overlay;

    const hasMedia = nextState === 'LIVE' || nextState === 'REPLAY_ACTIVE';
    els.videoStage.classList.toggle('has-media', hasMedia);
    els.stopBtn.disabled = !hasMedia;
    els.reconnectBtn.disabled = !lastMode || nextState === 'REQUESTING_PERMISSION';
    els.sourceLabelChip.textContent = sourceLabel || (hasMedia ? 'Active source' : 'No source active');
  }

  function stopSamplingLoop() {
    if (samplingTimer !== null) {
      clearInterval(samplingTimer);
      samplingTimer = null;
    }
  }

  function startSamplingLoop() {
    stopSamplingLoop();
    sampleWindowStart = performance.now();
    sampleWindowCount = 0;

    samplingTimer = setInterval(() => {
      if (currentState !== 'LIVE' && currentState !== 'REPLAY_ACTIVE') return;
      if (els.video.readyState < 2 || els.video.videoWidth === 0 || !ctx) return;

      const t0 = performance.now();
      ctx.drawImage(els.video, 0, 0, els.canvas.width, els.canvas.height);
      const latencyMs = performance.now() - t0;

      sampledFrames += 1;
      sampleWindowCount += 1;
      els.metricFrames.textContent = String(sampledFrames);
      els.metricLatency.textContent = `${latencyMs.toFixed(2)} ms`;

      const elapsedSec = (performance.now() - sampleWindowStart) / 1000;
      if (elapsedSec >= 1.0) {
        const measuredFps = sampleWindowCount / elapsedSec;
        els.metricSampleFps.textContent = measuredFps.toFixed(1);
        sampleWindowStart = performance.now();
        sampleWindowCount = 0;
      }
    }, SAMPLE_INTERVAL_MS);
  }

  function releaseMedia(reason, nextState = 'STOPPED') {
    stopSamplingLoop();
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
    els.metricSourceType.textContent = 'LIVE';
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
    els.metricSourceType.textContent = 'REPLAY';
    els.stageOverlayMetrics.textContent = `${w} × ${h} · REPLAY`;

    setUiState('REPLAY_ACTIVE', 'Synthetic Test Clip (Not LIVE)');
    startSamplingLoop();
    appendLog('Synthetic replay clip started (marked REPLAY, never LIVE).');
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
        `Local gateway connected (contract v${h.contractVersion}) · vision worker healthy: ${h.visionWorkerHealthy} · rawVideoStored: ${h.rawVideoStored}`;
    } catch {
      els.runtimePill.className = 'pill pill-offline';
      els.runtimePill.textContent = 'Runtime Offline';
      els.sidebarRuntimeDot.className = 'dot';
      els.sidebarRuntimeText.textContent = 'Runtime Offline (camera still local)';
      els.runtimeDetail.textContent =
        'Local runtime is not running at http://127.0.0.1:4310. Browser camera capture works standalone; start gateway with: bun run start:runtime';
    }
  }

  // Bind UI controls
  els.startLiveBtn.addEventListener('click', () => void startLiveCamera());
  els.emptyStartBtn.addEventListener('click', () => void startLiveCamera());
  els.loadReplayBtn.addEventListener('click', () => void startReplayClip());
  els.emptyReplayBtn.addEventListener('click', () => void startReplayClip());
  els.refreshDevicesBtn.addEventListener('click', () => void refreshDevices());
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

import { describe, expect, test } from 'bun:test';
import { LocalAiCompanion, OllamaLoopbackClient } from '@uvi/ai-companion';
import { CONTRACT_VERSION } from '@uvi/contracts';
import { createLocalRuntimeServer } from './server';

describe('@uvi/local-runtime (P03 control plane & security)', () => {
  test('health/ready/capabilities work on loopback and return honest state', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    try {
      const res = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`, {
        headers: { origin: 'http://127.0.0.1:4174' },
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('access-control-allow-origin')).toBe('http://127.0.0.1:4174');
      const data = (await res.json()) as Record<string, unknown>;
      expect(data.contractVersion).toBe(CONTRACT_VERSION);
      expect(data.phase).toBe('P17');
      expect(data.bindAddress).toBe('127.0.0.1');
      expect(data.rawVideoStored).toBe(false);

      const ready = await fetch(`http://127.0.0.1:${h.port}/api/v1/ready`);
      expect(ready.status).toBe(200);
    } finally {
      await h.stop();
    }
  });

  test('blocks untrusted Origin (403), DNS-rebinding Host (403), missing token (401), oversized body (413) and rate limits (429)', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0, rateLimitMax: 2 });
    try {
      const badOrigin = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`, {
        headers: { origin: 'https://evil.example' },
      });
      expect(badOrigin.status).toBe(403);

      const badHost = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`, {
        headers: { host: 'evil.example' },
      });
      expect(badHost.status).toBe(403);

      const unauth = await fetch(`http://127.0.0.1:${h.port}/api/v1/settings`);
      expect(unauth.status).toBe(401);

      const bigBody = await fetch(`http://127.0.0.1:${h.port}/api/v1/settings`, {
        method: 'PUT',
        headers: { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' },
        body: JSON.stringify({ huge: 'x'.repeat(70_000) }),
      });
      expect(bigBody.status).toBe(413);

      // 3rd request passing Host/Origin checks hits rate limit (max=2)
      const limited = await fetch(`http://127.0.0.1:${h.port}/api/v1/health`);
      expect(limited.status).toBe(429);
    } finally {
      await h.stop();
    }
  });

  test('authenticated session, settings, privacy wipe & redacted diagnostics', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const created = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      });
      expect(created.status).toBe(201);

      const stopped = await fetch(`http://127.0.0.1:${h.port}/api/v1/stop-all`, { method: 'POST', headers });
      expect(((await stopped.json()) as any).stoppedCount).toBe(1);

      await fetch(`http://127.0.0.1:${h.port}/api/v1/settings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ profile: 'balanced' }),
      });
      const diagText = await fetch(`http://127.0.0.1:${h.port}/api/v1/diagnostics`, { headers }).then((r) => r.text());
      expect(diagText).not.toContain(h.pairingToken);

      const wiped = await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy/wipe`, { method: 'POST', headers });
      expect(((await wiped.json()) as any).wiped).toBe(true);
    } finally {
      await h.stop();
    }
  });

  test('P03 hardening: validates camera sourceId, settings object shape, camera registration, and session state PATCH', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      // Unknown sourceId -> 404
      const missingSource = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'does-not-exist' }),
      });
      expect(missingSource.status).toBe(404);

      // Non-object settings payloads -> 400
      for (const bad of [[1, 2], 'not-an-object', null, 42]) {
        const badRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/settings`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(bad),
        });
        expect(badRes.status).toBe(400);
      }

      // Register camera requires auth
      const camUnauth = await fetch(`http://127.0.0.1:${h.port}/api/v1/cameras`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: 'cam-usb-1', name: 'USB Webcam', adapterType: 'usb' }),
      });
      expect(camUnauth.status).toBe(401);

      // RTSP adapter is gated (P16) -> 403
      const rtspDenied = await fetch(`http://127.0.0.1:${h.port}/api/v1/cameras`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ id: 'cam-rtsp-1', name: 'Office RTSP', adapterType: 'rtsp' }),
      });
      expect(rtspDenied.status).toBe(403);

      // Valid browser camera registration -> 201
      const camCreated = await fetch(`http://127.0.0.1:${h.port}/api/v1/cameras`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ id: 'cam-browser-1', name: 'FaceTime HD', adapterType: 'browser', deviceKey: 'dev-1' }),
      });
      expect(camCreated.status).toBe(201);

      // Create session + WS observe camera.state broadcast on PATCH
      const ws = new WebSocket(`ws://127.0.0.1:${h.port}/api/v1/ws?token=${h.pairingToken}`);
      const wsEvents: any[] = [];
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => resolve();
        ws.onerror = () => reject(new Error('WS failed'));
      });
      ws.onmessage = (evt) => wsEvents.push(JSON.parse(String(evt.data)));

      const sessRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'cam-browser-1' }),
      });
      expect(sessRes.status).toBe(201);
      const { session } = (await sessRes.json()) as { session: { id: string } };

      const badState = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${session.id}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'MAGIC_LIVE' }),
      });
      expect(badState.status).toBe(400);

      const missingSess = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/sess_missing/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'LIVE' }),
      });
      expect(missingSess.status).toBe(404);

      const liveRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${session.id}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'LIVE', width: 1280, height: 720, fps: 30 }),
      });
      expect(liveRes.status).toBe(200);
      const liveData = (await liveRes.json()) as { session: any };
      expect(liveData.session.state).toBe('LIVE');
      expect(liveData.session.negotiated_width).toBe(1280);
      expect(liveData.session.negotiated_height).toBe(720);
      expect(liveData.session.negotiated_fps).toBe(30);

      const stopRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${session.id}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'STOPPED', endReason: 'USER_STOP' }),
      });
      expect(stopRes.status).toBe(200);
      const stopData = (await stopRes.json()) as { session: any };
      expect(stopData.session.state).toBe('STOPPED');
      expect(stopData.session.ended_at_utc).toBeTruthy();
      expect(stopData.session.end_reason).toBe('USER_STOP');

      await new Promise((r) => setTimeout(r, 30));
      ws.close();

      const camStateMsgs = wsEvents.filter((m) => m.type === 'camera.state');
      expect(camStateMsgs.some((m) => m.payload.state === 'LIVE' && m.payload.sessionId === session.id)).toBe(true);
      expect(camStateMsgs.some((m) => m.payload.state === 'STOPPED' && m.payload.sessionId === session.id)).toBe(true);
    } finally {
      await h.stop();
    }
  });

  test('P05: guards malformed URI params, gates high-detail profile, updates telemetry & broadcasts overload', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      // Malformed % URI parameter -> 400 (never 500)
      const badSessionUri = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/%E0%A4%A/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'LIVE' }),
      });
      expect(badSessionUri.status).toBe(400);

      const badModelUri = await fetch(`http://127.0.0.1:${h.port}/api/v1/models/%E0%A4%A/enable`, {
        method: 'POST',
        headers,
      });
      expect(badModelUri.status).toBe(400);

      // List profiles includes balanced, low-resource, high-detail
      const listRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/profiles`);
      expect(listRes.status).toBe(200);
      const listData = (await listRes.json()) as { activeProfileId: string; profiles: Array<{ id: string }> };
      expect(listData.activeProfileId).toBe('balanced');
      expect(listData.profiles.map((p) => p.id).sort()).toEqual(['balanced', 'high-detail', 'low-resource']);

      // Switching to high-detail without <35ms baseline -> 409
      const gatedRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/profiles/active`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ profileId: 'high-detail' }),
      });
      expect(gatedRes.status).toBe(409);

      // Switching to low-resource succeeds
      const lowRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/profiles/active`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ profileId: 'low-resource' }),
      });
      expect(lowRes.status).toBe(200);
      expect(((await lowRes.json()) as any).activeProfileId).toBe('low-resource');

      // Telemetry rejects raw media (FRM-004)
      const rawMediaRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/pipeline/telemetry`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ queueDepth: 1, imageBase64: 'AAAA' }),
      });
      expect(rawMediaRes.status).toBe(400);

      // Connect WS and observe runtime.overloaded broadcast
      const ws = new WebSocket(`ws://127.0.0.1:${h.port}/api/v1/ws?token=${h.pairingToken}`);
      const wsMsgs: any[] = [];
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => resolve();
        ws.onerror = () => reject(new Error('WS failed'));
      });
      ws.onmessage = (evt) => wsMsgs.push(JSON.parse(String(evt.data)));

      const ovRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/pipeline/telemetry`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          queueDepth: 4,
          droppedFrames: 7,
          previewFps: 30,
          analysisFps: 5.5,
          p50LatencyMs: 120,
          p95LatencyMs: 165,
          overloaded: true,
          overloadReason: 'Queue stayed full',
        }),
      });
      expect(ovRes.status).toBe(200);
      await new Promise((r) => setTimeout(r, 25));
      ws.close();

      expect(wsMsgs.some((m) => m.type === 'runtime.overloaded')).toBe(true);
      const healthOv = (await fetch(`http://127.0.0.1:${h.port}/api/v1/health`).then((r) => r.json())) as any;
      expect(healthOv.overloaded).toBe(true);
      expect(healthOv.queueDepth).toBe(4);
      expect(healthOv.droppedFrames).toBe(7);

      // Fast <35ms telemetry unlocks high-detail profile
      await fetch(`http://127.0.0.1:${h.port}/api/v1/pipeline/telemetry`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          queueDepth: 0,
          p50LatencyMs: 8,
          p95LatencyMs: 14,
          overloaded: false,
          overloadReason: null,
        }),
      });
      const highRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/profiles/active`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ profileId: 'high-detail' }),
      });
      expect(highRes.status).toBe(200);
      expect(((await highRes.json()) as any).activeProfileId).toBe('high-detail');

      // Stop All resets live telemetry back to idle
      await fetch(`http://127.0.0.1:${h.port}/api/v1/stop-all`, { method: 'POST', headers });
      const healthAfterStop = (await fetch(`http://127.0.0.1:${h.port}/api/v1/health`).then((r) => r.json())) as any;
      expect(healthAfterStop.queueDepth).toBe(0);
      expect(healthAfterStop.overloaded).toBe(false);
      expect(healthAfterStop.previewFps).toBeNull();
    } finally {
      await h.stop();
    }
  });

  test('P06: exposes honest MODEL_UNAVAILABLE detection status and validated PATCH /api/v1/modules/:id', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const detRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/detections/status`);
      expect(detRes.status).toBe(200);
      const det = (await detRes.json()) as any;
      expect(det.phase).toBe('P17');
      expect(det.status).toBe('MODEL_UNAVAILABLE');
      expect(det.modelLoaded).toBe(false);
      expect(det.approvedModelsCount).toBe(0);
      expect(det.modules.length).toBe(6);

      // Auth & validation checks
      const unauth = await fetch(`http://127.0.0.1:${h.port}/api/v1/modules/human-detection`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ isEnabled: true }),
      });
      expect(unauth.status).toBe(401);

      const badUri = await fetch(`http://127.0.0.1:${h.port}/api/v1/modules/%E0%A4%A`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ isEnabled: true }),
      });
      expect(badUri.status).toBe(400);

      const badThresh = await fetch(`http://127.0.0.1:${h.port}/api/v1/modules/human-detection`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ threshold: 0.99 }),
      });
      expect(badThresh.status).toBe(400);

      const missingMod = await fetch(`http://127.0.0.1:${h.port}/api/v1/modules/no-such-mod`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ isEnabled: true }),
      });
      expect(missingMod.status).toBe(404);

      // Valid update + WS module.updated broadcast
      const ws = new WebSocket(`ws://127.0.0.1:${h.port}/api/v1/ws?token=${h.pairingToken}`);
      const wsMsgs: any[] = [];
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => resolve();
        ws.onerror = () => reject(new Error('WS failed'));
      });
      ws.onmessage = (evt) => wsMsgs.push(JSON.parse(String(evt.data)));

      const okPatch = await fetch(`http://127.0.0.1:${h.port}/api/v1/modules/human-detection`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ isEnabled: true, samplingFps: 12, threshold: 0.6 }),
      });
      expect(okPatch.status).toBe(200);
      const patched = ((await okPatch.json()) as any).module;
      expect(patched.is_enabled).toBe(1);
      expect(patched.sampling_fps).toBe(12);
      expect(patched.threshold).toBe(0.6);

      await new Promise((r) => setTimeout(r, 25));
      ws.close();
      expect(wsMsgs.some((m) => m.type === 'module.updated' && m.payload.module.id === 'human-detection')).toBe(true);
    } finally {
      await h.stop();
    }
  });

  test('P07: validates anonymous session tracks, rejects biometrics/names, and expires on STOPPED/stop-all', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const sessRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      });
      const sessId = ((await sessRes.json()) as any).session.id as string;

      const badUri = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/%E0%A4%A/tracks`);
      expect(badUri.status).toBe(400);

      const missingSess = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/sess_missing/tracks`);
      expect(missingSess.status).toBe(404);

      // Reject biometric field & non-anonymous label
      const bio = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${sessId}/tracks`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          trackId: 'trk-bio',
          sessionId: sessId,
          tempLabel: 'Person 01',
          entityClass: 'person',
          firstFrameId: 1,
          lastFrameId: 2,
          expiresOnSessionEnd: true,
          faceEmbedding: [0.1, 0.2],
        }),
      });
      expect(bio.status).toBe(400);

      const realName = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${sessId}/tracks`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          trackId: 'trk-name',
          sessionId: sessId,
          tempLabel: 'Ritik',
          entityClass: 'person',
          firstFrameId: 1,
          lastFrameId: 2,
          expiresOnSessionEnd: true,
        }),
      });
      expect(realName.status).toBe(400);

      // P07 hardening: reject negative or inverted frameId bounds
      const badBounds = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${sessId}/tracks`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          trackId: 'trk-bad-frames',
          sessionId: sessId,
          tempLabel: 'Person 01',
          entityClass: 'person',
          firstFrameId: 10,
          lastFrameId: 5,
          expiresOnSessionEnd: true,
        }),
      });
      expect(badBounds.status).toBe(400);

      const ws = new WebSocket(`ws://127.0.0.1:${h.port}/api/v1/ws?token=${h.pairingToken}`);
      const wsMsgs: any[] = [];
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => resolve();
        ws.onerror = () => reject(new Error('WS failed'));
      });
      ws.onmessage = (evt) => wsMsgs.push(JSON.parse(String(evt.data)));

      const okTrack = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${sessId}/tracks`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          trackId: 'trk-ok-1',
          sessionId: sessId,
          tempLabel: 'Person 01',
          entityClass: 'person',
          firstFrameId: 1,
          lastFrameId: 5,
          expiresOnSessionEnd: true,
        }),
      });
      expect(okTrack.status).toBe(201);

      const listed = (await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${sessId}/tracks`).then((r) => r.json())) as any;
      expect(listed.tracks.length).toBe(1);
      expect(listed.tracks[0].ended_at_utc).toBeNull();

      await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${sessId}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'STOPPED', endReason: 'USER_STOP' }),
      });
      const afterStop = (await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${sessId}/tracks`).then((r) => r.json())) as any;
      expect(afterStop.tracks[0].ended_at_utc).toBeTruthy();

      await new Promise((r) => setTimeout(r, 25));
      ws.close();
      expect(wsMsgs.some((m) => m.type === 'track.updated' && m.payload.track.temp_label === 'Person 01')).toBe(true);
    } finally {
      await h.stop();
    }
  });

  test('P08: configures hands-gestures module and evaluates 21-point hand gestures safely', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const modRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/modules/hands-gestures`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ isEnabled: true, samplingFps: 15, threshold: 0.55 }),
      });
      expect(modRes.status).toBe(200);
      expect(((await modRes.json()) as any).module.is_enabled).toBe(1);

      // Build open-palm 21-point hand
      const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.65, z: 0 }));
      lm[1] = { x: 0.44, y: 0.61, z: 0 }; lm[2] = { x: 0.39, y: 0.55, z: 0 };
      lm[3] = { x: 0.35, y: 0.49, z: 0 }; lm[4] = { x: 0.31, y: 0.43, z: 0 };
      [0.43, 0.48, 0.53, 0.58].forEach((mx, fi) => {
        const base = 5 + fi * 4;
        lm[base] = { x: mx, y: 0.51, z: 0 };
        lm[base + 1] = { x: mx, y: 0.43, z: 0 };
        lm[base + 2] = { x: mx, y: 0.37, z: 0 };
        lm[base + 3] = { x: mx, y: 0.31, z: 0 };
      });

      const okEval = await fetch(`http://127.0.0.1:${h.port}/api/v1/gestures/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ hand: { handedness: 'Right', landmarks: lm } }),
      });
      expect(okEval.status).toBe(200);
      const obs = ((await okEval.json()) as any).observation;
      expect(obs.fingerCount).toBe(5);
      expect(obs.gesture).toBe('open_palm');

      const badCount = await fetch(`http://127.0.0.1:${h.port}/api/v1/gestures/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ hand: { handedness: 'Right', landmarks: lm.slice(0, 5) } }),
      });
      expect(badCount.status).toBe(400);

      const badMedia = await fetch(`http://127.0.0.1:${h.port}/api/v1/gestures/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ hand: { handedness: 'Right', landmarks: lm, imageBase64: 'AAAA' } }),
      });
      expect(badMedia.status).toBe(400);

      // P08 hardening: top-level raw media key outside `hand` also rejected
      const topMedia = await fetch(`http://127.0.0.1:${h.port}/api/v1/gestures/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ hand: { handedness: 'Right', landmarks: lm }, imageBase64: 'AAAA' }),
      });
      expect(topMedia.status).toBe(400);
    } finally {
      await h.stop();
    }
  });

  test('P09: evaluates body pose posture safely with occlusion uncertainty & non-medical disclaimer', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const standingPose = {
        keypoints: [
          { name: 'left_shoulder', x: 0.44, y: 0.25, visibility: 0.9 },
          { name: 'right_shoulder', x: 0.56, y: 0.25, visibility: 0.9 },
          { name: 'left_hip', x: 0.45, y: 0.50, visibility: 0.9 },
          { name: 'left_knee', x: 0.45, y: 0.72, visibility: 0.9 },
          { name: 'left_ankle', x: 0.45, y: 0.92, visibility: 0.9 },
        ],
      };
      const okRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/pose/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ pose: standingPose }),
      });
      expect(okRes.status).toBe(200);
      const obs = ((await okRes.json()) as any).observation;
      expect(obs.posture).toBe('standing-like');
      expect(obs.nonMedicalDisclaimer).toContain('Not a medical diagnosis');

      const occludedRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/pose/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          pose: {
            keypoints: [
              { name: 'left_shoulder', x: 0.44, y: 0.25, visibility: 0.9 },
              { name: 'left_hip', x: 0.45, y: 0.50, visibility: 0.9 },
              { name: 'left_knee', x: 0.45, y: 0.72, visibility: 0.1 },
            ],
          },
        }),
      });
      expect(occludedRes.status).toBe(200);
      const oObs = ((await occludedRes.json()) as any).observation;
      expect(oObs.posture).toBe('unknown');
      expect(oObs.occludedJoints).toEqual(['left_knee']);

      const badPose = await fetch(`http://127.0.0.1:${h.port}/api/v1/pose/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ pose: { keypoints: [] } }),
      });
      expect(badPose.status).toBe(400);

      const badMedia = await fetch(`http://127.0.0.1:${h.port}/api/v1/pose/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ pose: standingPose, rawFrame: 'AAAA' }),
      });
      expect(badMedia.status).toBe(400);
    } finally {
      await h.stop();
    }
  });

  test('P10: manages zones CRUD and evaluates uncalibrated vs calibrated motion & zone entry', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const badPoly = await fetch(`http://127.0.0.1:${h.port}/api/v1/zones`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ id: 'z-bad', sourceId: 'replay-synthetic', name: 'Bad', polygon: [{ x: 0.1, y: 0.1 }] }),
      });
      expect(badPoly.status).toBe(400);

      const badCam = await fetch(`http://127.0.0.1:${h.port}/api/v1/zones`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: 'z-nocam',
          sourceId: 'missing-cam',
          name: 'NoCam',
          polygon: [{ x: 0.1, y: 0.1 }, { x: 0.5, y: 0.1 }, { x: 0.5, y: 0.5 }],
        }),
      });
      expect(badCam.status).toBe(404);

      const badDelUri = await fetch(`http://127.0.0.1:${h.port}/api/v1/zones/%E0%A4%A`, {
        method: 'DELETE',
        headers,
      });
      expect(badDelUri.status).toBe(400);

      const ws = new WebSocket(`ws://127.0.0.1:${h.port}/api/v1/ws?token=${h.pairingToken}`);
      const wsMsgs: any[] = [];
      await new Promise<void>((resolve, reject) => {
        ws.onopen = () => resolve();
        ws.onerror = () => reject(new Error('WS failed'));
      });
      ws.onmessage = (evt) => wsMsgs.push(JSON.parse(String(evt.data)));

      const okZone = await fetch(`http://127.0.0.1:${h.port}/api/v1/zones`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: 'zone-entry',
          sourceId: 'replay-synthetic',
          name: 'Entry Zone',
          polygon: [{ x: 0.1, y: 0.1 }, { x: 0.6, y: 0.1 }, { x: 0.6, y: 0.6 }, { x: 0.1, y: 0.6 }],
        }),
      });
      expect(okZone.status).toBe(201);

      const listed = (await fetch(`http://127.0.0.1:${h.port}/api/v1/zones?sourceId=replay-synthetic`).then((r) => r.json())) as any;
      expect(listed.zones.length).toBe(1);

      const track = {
        trackId: 't1',
        tempLabel: 'Person 01',
        trajectory: [
          { frameId: 1, x: 0.2, y: 0.3, monotonicMs: 0 },
          { frameId: 2, x: 0.4, y: 0.3, monotonicMs: 1000 },
        ],
      };

      const uncalRes = (await fetch(`http://127.0.0.1:${h.port}/api/v1/motion/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic', tracks: [track], frameId: 2, nowMs: 1000 }),
      }).then((r) => r.json())) as any;
      expect(uncalRes.motions[0].direction).toBe('right');
      expect(uncalRes.motions[0].physicalSpeedMetersPerSec).toBeNull();
      expect(uncalRes.transitions[0].transition).toBe('entered');
      expect(uncalRes.occupancyByZone['zone-entry']).toEqual(['Person 01']);

      const calRes = (await fetch(`http://127.0.0.1:${h.port}/api/v1/motion/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sourceId: 'replay-synthetic',
          tracks: [track],
          calibration: { frameWidthMeters: 5, frameHeightMeters: 3 },
          frameId: 2,
          nowMs: 1000,
        }),
      }).then((r) => r.json())) as any;
      expect(calRes.motions[0].calibrated).toBe(true);
      expect(calRes.motions[0].physicalSpeedMetersPerSec).toBeCloseTo(1.0, 4);

      const delRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/zones/zone-entry`, { method: 'DELETE', headers });
      expect(delRes.status).toBe(200);
      await new Promise((r) => setTimeout(r, 25));
      ws.close();
      expect(wsMsgs.some((m) => m.type === 'zone.updated' && m.payload.zone.id === 'zone-entry')).toBe(true);

      // P10 hardening: invalid inline zone on /api/v1/motion/evaluate -> 400
      const badInlineZone = await fetch(`http://127.0.0.1:${h.port}/api/v1/motion/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ tracks: [track], zones: [{ id: 'bad', name: 'Bad', polygon: [] }] }),
      });
      expect(badInlineZone.status).toBe(400);
    } finally {
      await h.stop();
    }
  });

  test('P11: evaluates object-zone occupancy & hand-object proximity safely without intent claims', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const hand = { handedness: 'Right', landmarks: Array.from({ length: 21 }, () => ({ x: 0.52, y: 0.45, z: 0 })) };
      const cup = { trackId: 'obj-1', tempLabel: 'Object 01', entityClass: 'cup', box: { x: 0.4, y: 0.4, w: 0.1, h: 0.1 } };
      const zone = {
        id: 'desk',
        sourceId: 'replay-synthetic',
        name: 'Desk',
        polygon: [{ x: 0.3, y: 0.3 }, { x: 0.7, y: 0.3 }, { x: 0.7, y: 0.7 }, { x: 0.3, y: 0.7 }],
      };

      const res = await fetch(`http://127.0.0.1:${h.port}/api/v1/interactions/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ objectTracks: [cup], hands: [hand], zones: [zone], frameId: 1, nowMs: 100 }),
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.objectZoneOccupancy[0].status).toBe('entered');
      expect(data.proximities[0].near).toBe(true);
      expect(data.proximities[0].uncertainty).toContain('cannot confirm physical contact');

      const badRaw = await fetch(`http://127.0.0.1:${h.port}/api/v1/interactions/evaluate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ objectTracks: [cup], imageBase64: 'AAAA' }),
      });
      expect(badRaw.status).toBe(400);
    } finally {
      await h.stop();
    }
  });

  test('P12: event lifecycle ingest, immutable evidence provenance, filtering, invalid transition 409, and metadata export', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const sessRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      });
      const sessId = ((await sessRes.json()) as any).session.id as string;

      // Reject FRM-004 raw media & prohibited claims
      const rawRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionId: sessId,
          sourceId: 'replay-synthetic',
          eventType: 'gesture.open_palm',
          category: 'gesture',
          summary: 'Open palm detected',
          frameId: 1,
          moduleId: 'hands-gestures',
          modelVersion: 'builtin-1.0.0',
          monotonicMs: 100,
          imageBase64: 'AAAA',
        }),
      });
      expect(rawRes.status).toBe(400);

      const badClaim = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionId: sessId,
          sourceId: 'replay-synthetic',
          eventType: 'face.smiling',
          category: 'human',
          summary: 'Smiling face detected',
          frameId: 1,
          moduleId: 'human-detection',
          modelVersion: 'builtin-1.0.0',
          monotonicMs: 100,
        }),
      });
      expect(badClaim.status).toBe(400);

      // 3-frame confirmation: DETECTED -> OBSERVING -> CONFIRMED
      const ingest = (frameId: number, monotonicMs: number) =>
        fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            sessionId: sessId,
            sourceId: 'replay-synthetic',
            eventType: 'gesture.open_palm',
            category: 'gesture',
            summary: 'Open palm gesture observed',
            frameId,
            moduleId: 'hands-gestures',
            modelVersion: 'builtin-1.0.0',
            monotonicMs,
            evidencePayload: { fingerCount: 5 },
          }),
        });

      const r1 = await ingest(1, 0);
      expect(r1.status).toBe(201);
      const d1 = (await r1.json()) as any;
      expect(d1.event.lifecycle_state).toBe('DETECTED');
      const eventId = d1.event.id as string;

      // Attempting DETECTED -> CONFIRMED directly returns 409
      const jump = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/${eventId}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'CONFIRMED' }),
      });
      expect(jump.status).toBe(409);

      const d2 = (await ingest(2, 100).then((r) => r.json())) as any;
      expect(d2.event.lifecycle_state).toBe('OBSERVING');

      const d3 = (await ingest(3, 200).then((r) => r.json())) as any;
      expect(d3.event.lifecycle_state).toBe('CONFIRMED');
      expect(d3.event.evidence.length).toBe(3);

      // Cooldown suppression prevents duplicate confirmed event
      const d4 = (await ingest(4, 300).then((r) => r.json())) as any;
      expect(d4.suppressedByCooldown).toBe(true);
      expect(d4.event.id).toBe(eventId);
      expect(d4.event.evidence.length).toBe(3);

      // Filterable timeline & detail endpoint
      const list = (await fetch(`http://127.0.0.1:${h.port}/api/v1/events?state=CONFIRMED&category=gesture&search=palm`).then(
        (r) => r.json()
      )) as any;
      expect(list.total).toBe(1);
      expect(list.events[0].evidence_count).toBe(3);

      const badUri = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/%E0%A4%A`);
      expect(badUri.status).toBe(400);

      const missing = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/evt_missing`);
      expect(missing.status).toBe(404);

      const detail = (await fetch(`http://127.0.0.1:${h.port}/api/v1/events/${eventId}`).then((r) => r.json())) as any;
      expect(detail.event.id).toBe(eventId);
      expect(detail.event.evidence[2].frame_id_start).toBe(1);
      expect(detail.event.evidence[2].frame_id_end).toBe(3);

      // Resolve confirmed event, then verify EXPIRED/CONFIRMED transition from RESOLVED returns 409
      const resolved = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/${eventId}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'RESOLVED' }),
      });
      expect(resolved.status).toBe(200);
      const backToConf = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/${eventId}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'CONFIRMED' }),
      });
      expect(backToConf.status).toBe(409);

      // Metadata export requires auth, supports JSON & CSV without raw video
      const unauthExp = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/export`);
      expect(unauthExp.status).toBe(401);

      const expJson = (await fetch(`http://127.0.0.1:${h.port}/api/v1/events/export?format=json`, { headers }).then(
        (r) => r.json()
      )) as any;
      expect(expJson.rawVideoIncluded).toBe(false);
      expect(expJson.total).toBe(1);

      const expCsvRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/export?format=csv`, { headers });
      expect(expCsvRes.status).toBe(200);
      expect(expCsvRes.headers.get('content-type')).toContain('text/csv');
      const csv = await expCsvRes.text();
      expect(csv).toContain('lifecycle_state');
      expect(csv).toContain('Open palm gesture observed');

      // P12 hardening: unknown trackId -> 404 (not SQLite FK 500), stop-all expires open DETECTED events
      const missingTrk = await fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionId: sessId,
          sourceId: 'replay-synthetic',
          trackId: 'trk_does_not_exist',
          eventType: 'zone.entered',
          category: 'motion',
          summary: 'Person 01 entered zone',
          frameId: 5,
          moduleId: 'motion-zones',
          modelVersion: 'builtin-1.0.0',
          monotonicMs: 400,
        }),
      });
      expect(missingTrk.status).toBe(404);

      const openRes = (await fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionId: sessId,
          sourceId: 'replay-synthetic',
          eventType: 'motion.burst',
          category: 'motion',
          summary: 'Motion burst detected',
          frameId: 20,
          moduleId: 'motion-zones',
          modelVersion: 'builtin-1.0.0',
          monotonicMs: 2000,
        }),
      }).then((r) => r.json())) as any;
      expect(openRes.event.lifecycle_state).toBe('DETECTED');
      const stopAll = (await fetch(`http://127.0.0.1:${h.port}/api/v1/stop-all`, { method: 'POST', headers }).then(
        (r) => r.json()
      )) as any;
      expect(stopAll.expiredEvents).toBeGreaterThanOrEqual(1);
      const afterStopEv = (await fetch(`http://127.0.0.1:${h.port}/api/v1/events/${openRes.event.id}`).then((r) =>
        r.json()
      )) as any;
      expect(afterStopEv.event.lifecycle_state).toBe('EXPIRED');
    } finally {
      await h.stop();
    }
  });

  test('P13: local AI companion status, auth/FRM-004 guards, abstention, grounded citations, and anti-hallucination VLM check', async () => {
    const offlineCompanion = new LocalAiCompanion({
      fetchImpl: async () => {
        throw new Error('offline');
      },
    });
    const h = createLocalRuntimeServer({ portOverride: 0, aiCompanion: offlineCompanion });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const st = (await fetch(`http://127.0.0.1:${h.port}/api/v1/ai/status`).then((r) => r.json())) as any;
      expect(st.status.loopbackOnly).toBe(true);
      expect(st.status.vlmStatus).toBe('OLLAMA_UNAVAILABLE');
      expect(st.suggestedPrompts.length).toBeGreaterThan(0);

      // Auth & FRM-004 checks
      const unauth = await fetch(`http://127.0.0.1:${h.port}/api/v1/ai/ask`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: 'What happened?' }),
      });
      expect(unauth.status).toBe(401);

      const rawMedia = await fetch(`http://127.0.0.1:${h.port}/api/v1/ai/ask`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: 'What happened?', imageBase64: 'AAAA' }),
      });
      expect(rawMedia.status).toBe(400);

      // Empty evidence abstains
      const empty = (await fetch(`http://127.0.0.1:${h.port}/api/v1/ai/ask`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: 'What happened recently?' }),
      }).then((r) => r.json())) as any;
      expect(empty.commentary.abstained).toBe(true);
      expect(empty.commentary.isAiInterpretation).toBe(true);

      // Prohibited question abstains even with confirmed events
      const sessId = ((await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;
      const ingest = (frameId: number, monotonicMs: number) =>
        fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            sessionId: sessId,
            sourceId: 'replay-synthetic',
            eventType: 'gesture.open_palm',
            category: 'gesture',
            summary: 'Open palm gesture observed',
            frameId,
            moduleId: 'hands-gestures',
            modelVersion: 'builtin-1.0.0',
            monotonicMs,
          }),
        });
      await ingest(1, 0);
      await ingest(2, 100);
      const conf = (await ingest(3, 200).then((r) => r.json())) as any;
      const confId = conf.event.id as string;

      const prohib = (await fetch(`http://127.0.0.1:${h.port}/api/v1/ai/ask`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: 'Is this person happy and honest?', sessionId: sessId }),
      }).then((r) => r.json())) as any;
      expect(prohib.commentary.abstained).toBe(true);

      const grounded = (await fetch(`http://127.0.0.1:${h.port}/api/v1/ai/ask`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: 'What gestures were detected?', sessionId: sessId }),
      }).then((r) => r.json())) as any;
      expect(grounded.commentary.abstained).toBe(false);
      expect(grounded.commentary.evidenceRefs).toEqual([confId]);
      expect(grounded.referencedEvents[0].id).toBe(confId);

      // P13 hardening: cross-session eventIds are excluded when sessionId is supplied
      const otherSess = ((await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;
      const cross = (await fetch(`http://127.0.0.1:${h.port}/api/v1/ai/ask`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: 'What gestures were detected?', sessionId: otherSess, eventIds: [confId, confId] }),
      }).then((r) => r.json())) as any;
      expect(cross.commentary.abstained).toBe(true);
    } finally {
      await h.stop();
    }

    // Separate server with hallucinating mocked Ollama VLM
    const badVlm = new LocalAiCompanion(
      new OllamaLoopbackClient({
        fetchImpl: async (input) => {
          if (String(input).endsWith('/api/tags')) return Response.json({ models: [{ name: 'mock-vl:latest' }] });
          return Response.json({
            response: JSON.stringify({
              abstained: false,
              observedFacts: ['Person is smiling happily.'],
              evidenceRefs: ['evt_hallucinated_999'],
              uncertainty: 'Low',
            }),
          });
        },
      })
    );
    const h2 = createLocalRuntimeServer({ portOverride: 0, aiCompanion: badVlm });
    const h2Headers = { 'x-uvi-token': h2.pairingToken, 'content-type': 'application/json' };
    try {
      const s2 = ((await fetch(`http://127.0.0.1:${h2.port}/api/v1/sessions`, {
        method: 'POST',
        headers: h2Headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;
      const send = (f: number, ms: number) =>
        fetch(`http://127.0.0.1:${h2.port}/api/v1/events/ingest`, {
          method: 'POST',
          headers: h2Headers,
          body: JSON.stringify({
            sessionId: s2,
            sourceId: 'replay-synthetic',
            eventType: 'gesture.open_palm',
            category: 'gesture',
            summary: 'Open palm gesture observed',
            frameId: f,
            moduleId: 'hands-gestures',
            modelVersion: 'builtin-1.0.0',
            monotonicMs: ms,
          }),
        });
      await send(1, 0);
      await send(2, 100);
      await send(3, 200);
      const ans = (await fetch(`http://127.0.0.1:${h2.port}/api/v1/ai/ask`, {
        method: 'POST',
        headers: h2Headers,
        body: JSON.stringify({ question: 'Describe the gesture', sessionId: s2 }),
      }).then((r) => r.json())) as any;
      expect(ans.vlmUsed).toBe(true);
      expect(ans.commentary.abstained).toBe(true);
      expect(ans.commentary.evidenceRefs).toEqual([]);
    } finally {
      await h2.stop();
    }
  });

  test('P14: opt-in experiences & safe local automations with preview, cooldown, and stop-all', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      // Unsafe action rejected
      const badRule = await fetch(`http://127.0.0.1:${h.port}/api/v1/automations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: 'Bad Shell',
          triggerEventType: 'gesture.*',
          conditions: [],
          actionType: 'SHELL_EXEC',
          cooldownMs: 1000,
        }),
      });
      expect(badRule.status).toBe(400);

      // Dry-run preview
      const prev = (await fetch(`http://127.0.0.1:${h.port}/api/v1/automations/preview`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          rule: {
            name: 'Highlight',
            triggerEventType: 'gesture.*',
            conditions: [{ field: 'category', op: 'eq', value: 'gesture' }],
            actionType: 'VISUAL_HIGHLIGHT',
            cooldownMs: 1000,
          },
          event: {
            eventType: 'gesture.open_palm',
            category: 'gesture',
            lifecycleState: 'CONFIRMED',
            summary: 'Open palm observed',
          },
        }),
      }).then((r) => r.json())) as any;
      expect(prev.wouldExecute).toBe(true);

      // Create & enable safe rule
      const created = (await fetch(`http://127.0.0.1:${h.port}/api/v1/automations`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: 'Highlight Open Palm',
          triggerEventType: 'gesture.*',
          conditions: [{ field: 'category', op: 'eq', value: 'gesture' }],
          actionType: 'VISUAL_HIGHLIGHT',
          cooldownMs: 60_000,
        }),
      }).then((r) => r.json())) as any;
      const ruleId = created.rule.id as string;
      expect(created.rule.enabled).toBe(false);

      await fetch(`http://127.0.0.1:${h.port}/api/v1/automations/${ruleId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ enabled: true }),
      });

      // Start opt-in experience
      const startExp = await fetch(`http://127.0.0.1:${h.port}/api/v1/experiences/gesture-reaction/start`, {
        method: 'POST',
        headers,
      });
      expect(startExp.status).toBe(200);

      // Ingest 3 frames to confirm gesture event -> triggers rule & experience
      const sessId = ((await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;

      const send = (f: number, ms: number) =>
        fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            sessionId: sessId,
            sourceId: 'replay-synthetic',
            eventType: 'gesture.open_palm',
            category: 'gesture',
            summary: 'Open palm gesture observed',
            frameId: f,
            moduleId: 'hands-gestures',
            modelVersion: 'builtin-1.0.0',
            monotonicMs: ms,
          }),
        });
      await send(1, 0);
      await send(2, 100);
      await send(3, 200);

      const execs = (await fetch(`http://127.0.0.1:${h.port}/api/v1/automations/executions?ruleId=${ruleId}`).then((r) =>
        r.json()
      )) as any;
      expect(execs.executions.length).toBe(1);
      expect(execs.executions[0].status).toBe('EXECUTED');

      const exps = (await fetch(`http://127.0.0.1:${h.port}/api/v1/experiences`).then((r) => r.json())) as any;
      const reaction = exps.states.find((s: any) => s.id === 'gesture-reaction');
      expect(reaction.triggerCount).toBe(1);
      expect(reaction.active).toBe(true);

      // Confirm second event with different eventType -> hits 60s cooldown on rule
      const send2 = (f: number, ms: number) =>
        fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            sessionId: sessId,
            sourceId: 'replay-synthetic',
            eventType: 'gesture.thumbs_up',
            category: 'gesture',
            summary: 'Thumbs up gesture observed',
            frameId: f,
            moduleId: 'hands-gestures',
            modelVersion: 'builtin-1.0.0',
            monotonicMs: ms,
          }),
        });
      await send2(10, 500);
      await send2(11, 600);
      await send2(12, 700);
      const execs2 = (await fetch(`http://127.0.0.1:${h.port}/api/v1/automations/executions?ruleId=${ruleId}`).then((r) =>
        r.json()
      )) as any;
      expect(execs2.executions.some((e: any) => e.status === 'SKIPPED_COOLDOWN')).toBe(true);

      // Stop All stops active experiences
      const stopAll = (await fetch(`http://127.0.0.1:${h.port}/api/v1/stop-all`, { method: 'POST', headers }).then(
        (r) => r.json()
      )) as any;
      expect(stopAll.stoppedExperiences).toBe(1);

      const del = await fetch(`http://127.0.0.1:${h.port}/api/v1/automations/${ruleId}`, {
        method: 'DELETE',
        headers,
      });
      expect(del.status).toBe(200);

      // P14 hardening: preview rejects raw media (FRM-004)
      const badPrev = await fetch(`http://127.0.0.1:${h.port}/api/v1/automations/preview`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ rule: { name: 'x', triggerEventType: 'a', conditions: [], actionType: 'LOG_ENTRY', cooldownMs: 500 }, event: { eventType: 'a' }, imageBase64: 'AAAA' }),
      });
      expect(badPrev.status).toBe(400);
    } finally {
      await h.stop();
    }
  });

  test('P15: analytics summary honesty, snapshots, spatial heatmap, FRM-004 guard & JSON/CSV exports', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      // Honest empty summary
      const empty = (await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/summary`).then((r) => r.json())) as any;
      expect(empty.report.sampleSize).toBe(0);
      expect(empty.report.coverageRatio).toBe(0);
      expect(empty.report.rawVideoIncluded).toBe(false);

      // Ingest 3-frame confirmed event + 1-frame transient event
      const sessId = ((await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;

      const send = (eventType: string, f: number, ms: number) =>
        fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            sessionId: sessId,
            sourceId: 'replay-synthetic',
            eventType,
            category: 'gesture',
            summary: `${eventType} observed`,
            frameId: f,
            moduleId: 'hands-gestures',
            modelVersion: 'builtin-1.0.0',
            monotonicMs: ms,
          }),
        });
      await send('gesture.open_palm', 1, 0);
      await send('gesture.open_palm', 2, 100);
      await send('gesture.open_palm', 3, 200);
      await send('gesture.noise', 10, 1000); // transient DETECTED only

      const sum = (await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/summary?sourceId=replay-synthetic`).then(
        (r) => r.json()
      )) as any;
      expect(sum.report.totalEventsInScope).toBe(2);
      expect(sum.report.confirmedCount).toBe(1);
      expect(sum.report.coverageRatio).toBe(0.5);

      // Save & list snapshot + P15 hardening (unknown sessionId -> 404)
      const badSnap = await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/snapshots`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sessionId: 'sess_does_not_exist' }),
      });
      expect(badSnap.status).toBe(404);

      const snapRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/snapshots`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      });
      expect(snapRes.status).toBe(201);
      const snaps = (await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/snapshots?sourceId=replay-synthetic`).then(
        (r) => r.json()
      )) as any;
      expect(snaps.snapshots.length).toBe(1);

      // Heatmap valid & FRM-004 rejected
      const hm = (await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/heatmap`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ cols: 6, rows: 4, points: [{ x: 0.2, y: 0.2 }, { x: 0.21, y: 0.22 }] }),
      }).then((r) => r.json())) as any;
      expect(hm.heatmap.sampleSize).toBe(2);
      expect(hm.heatmap.maxCellCount).toBe(2);

      const badHm = await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/heatmap`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ points: [], imageBase64: 'AAAA' }),
      });
      expect(badHm.status).toBe(400);

      // Export requires auth, supports JSON & CSV
      expect((await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/export`)).status).toBe(401);
      const expCsv = await fetch(`http://127.0.0.1:${h.port}/api/v1/analytics/export?format=csv`, { headers });
      expect(expCsv.status).toBe(200);
      expect(expCsv.headers.get('content-type')).toContain('text/csv');
      expect(await expCsv.text()).toContain('section,key,confirmed_count');
    } finally {
      await h.stop();
    }
  });

  test('P16: phase-gated RTSP credential redaction, multi-camera single-source gate & concurrent isolation', async () => {
    // Default server: both RTSP & multi-camera gated off
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      const st = (await fetch(`http://127.0.0.1:${h.port}/api/v1/multi-camera/status`).then((r) => r.json())) as any;
      expect(st.multiCameraEnabled).toBe(false);
      expect(st.rtspEnabled).toBe(false);
      expect(st.crossCameraReIdEnabled).toBe(false);

      // Register second local browser camera
      expect(
        (
          await fetch(`http://127.0.0.1:${h.port}/api/v1/cameras`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ id: 'cam-2', name: 'USB Cam 2', adapterType: 'usb' }),
          })
        ).status
      ).toBe(201);

      // Start session on replay-synthetic -> LIVE, then attempt second LIVE on cam-2 -> 409
      const s1 = ((await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;
      const s2 = ((await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'cam-2' }),
      }).then((r) => r.json())) as any).session.id as string;

      expect(
        (
          await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${s1}/state`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ state: 'LIVE' }),
          })
        ).status
      ).toBe(200);

      const blockedMulti = await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions/${s2}/state`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ state: 'LIVE' }),
      });
      expect(blockedMulti.status).toBe(409);

      // Protect built-in replay camera from deletion (409)
      expect(
        (await fetch(`http://127.0.0.1:${h.port}/api/v1/cameras/replay-synthetic`, { method: 'DELETE', headers })).status
      ).toBe(409);
      expect(
        (await fetch(`http://127.0.0.1:${h.port}/api/v1/cameras/cam-2`, { method: 'DELETE', headers })).status
      ).toBe(200);
      expect((await fetch(`http://127.0.0.1:${h.port}/api/v1/cameras/%E0%A4%A`)).status).toBe(400);
    } finally {
      await h.stop();
    }

    // Opt-in server: RTSP enabled (still no live decoder, credentials redacted) + multi-camera enabled
    const h2 = createLocalRuntimeServer({ portOverride: 0, rtspEnabled: true, multiCameraEnabled: true, maxConcurrentCameras: 2 });
    const h2Headers = { 'x-uvi-token': h2.pairingToken, 'content-type': 'application/json' };
    try {
      const noLic = await fetch(`http://127.0.0.1:${h2.port}/api/v1/cameras`, {
        method: 'POST',
        headers: h2Headers,
        body: JSON.stringify({
          id: 'rtsp-1',
          name: 'Lobby RTSP',
          adapterType: 'rtsp',
          endpoint: 'rtsp://admin:supersecret@192.168.1.99:554/stream1',
          licenseAcknowledged: false,
        }),
      });
      expect(noLic.status).toBe(400);

      const rtspOkRes = await fetch(`http://127.0.0.1:${h2.port}/api/v1/cameras`, {
        method: 'POST',
        headers: h2Headers,
        body: JSON.stringify({
          id: 'rtsp-1',
          name: 'Lobby RTSP',
          adapterType: 'rtsp',
          endpoint: 'rtsp://admin:supersecret@192.168.1.99:554/stream1',
          licenseAcknowledged: true,
        }),
      });
      expect(rtspOkRes.status).toBe(201);
      const rtspText = await rtspOkRes.text();
      expect(rtspText).not.toContain('supersecret');
      expect(rtspText).not.toContain('admin');
      const rtspData = JSON.parse(rtspText) as any;
      expect(rtspData.credentialStored).toBe(false);
      expect(rtspData.ingestStatus).toBe('PHASE_GATED_NO_ACTIVE_DECODER');
      expect(rtspData.camera.redacted_endpoint).toBe('rtsp://[REDACTED]@192.168.1.99:554/stream1');

      // Audit logs must also never contain plaintext password
      const diagText = await fetch(`http://127.0.0.1:${h2.port}/api/v1/diagnostics`, { headers: h2Headers }).then((r) => r.text());
      expect(diagText).not.toContain('supersecret');

      // Concurrent 2 sessions allowed with crossCameraLinkingAllowed: false
      const sa = ((await fetch(`http://127.0.0.1:${h2.port}/api/v1/sessions`, {
        method: 'POST',
        headers: h2Headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;
      const sb = ((await fetch(`http://127.0.0.1:${h2.port}/api/v1/sessions`, {
        method: 'POST',
        headers: h2Headers,
        body: JSON.stringify({ sourceId: 'rtsp-1' }),
      }).then((r) => r.json())) as any).session.id as string;
      expect(
        (await fetch(`http://127.0.0.1:${h2.port}/api/v1/sessions/${sa}/state`, { method: 'PATCH', headers: h2Headers, body: JSON.stringify({ state: 'LIVE' }) })).status
      ).toBe(200);
      expect(
        (await fetch(`http://127.0.0.1:${h2.port}/api/v1/sessions/${sb}/state`, { method: 'PATCH', headers: h2Headers, body: JSON.stringify({ state: 'LIVE' }) })).status
      ).toBe(200);
      const st2 = (await fetch(`http://127.0.0.1:${h2.port}/api/v1/multi-camera/status`).then((r) => r.json())) as any;
      expect(st2.activeCount).toBe(2);
      expect(st2.crossCameraReIdEnabled).toBe(false);

      // P16 hardening: deleting a LIVE camera clears its multiCamera slot
      const delLive = (await fetch(`http://127.0.0.1:${h2.port}/api/v1/cameras/rtsp-1`, {
        method: 'DELETE',
        headers: h2Headers,
      }).then((r) => r.json())) as any;
      expect(delLive.clearedSlots).toBe(1);
      const stAfter = (await fetch(`http://127.0.0.1:${h2.port}/api/v1/multi-camera/status`).then((r) => r.json())) as any;
      expect(stAfter.activeCount).toBe(1);
    } finally {
      await h2.stop();
    }
  });

  test('P17: privacy retention policy update, raw-media disable gate, retention sweep & selective deletion', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    const headers = { 'x-uvi-token': h.pairingToken, 'content-type': 'application/json' };
    try {
      // Raw media storage remains blocked (403)
      const rawEnable = await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ rawMediaStorageEnabled: true }),
      });
      expect(rawEnable.status).toBe(403);

      // Update retention days
      const upd = await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ eventRetentionDays: 14, snapshotRetentionDays: 5, logRetentionDays: 10 }),
      });
      expect(upd.status).toBe(200);
      const policy = ((await upd.json()) as any).policy;
      expect(policy.event_retention_days).toBe(14);
      expect(policy.raw_media_storage_enabled).toBe(0);

      // Seed one event and verify selective delete requires explicit confirm string
      const sessId = ((await fetch(`http://127.0.0.1:${h.port}/api/v1/sessions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ sourceId: 'replay-synthetic' }),
      }).then((r) => r.json())) as any).session.id as string;
      await fetch(`http://127.0.0.1:${h.port}/api/v1/events/ingest`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionId: sessId,
          sourceId: 'replay-synthetic',
          eventType: 'gesture.open_palm',
          category: 'gesture',
          summary: 'Open palm detected',
          frameId: 1,
          moduleId: 'hands-gestures',
          modelVersion: 'builtin-1.0.0',
          monotonicMs: 100,
        }),
      });

      const unconfirmed = await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy/delete`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ scopes: ['events'], confirm: 'NO' }),
      });
      expect(unconfirmed.status).toBe(400);

      const retRes = await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy/retention/apply`, {
        method: 'POST',
        headers,
      });
      expect(retRes.status).toBe(200);

      const delRes = (await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy/delete`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ scopes: ['events'], category: 'gesture', confirm: 'DELETE_SELECTED' }),
      }).then((r) => r.json())) as any;
      expect(delRes.deleted).toBe(true);
      expect(delRes.deletedByScope.events).toBe(1);

      // Optional confirm guard on wipe
      const badWipe = await fetch(`http://127.0.0.1:${h.port}/api/v1/privacy/wipe`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ confirm: 'WRONG' }),
      });
      expect(badWipe.status).toBe(400);
    } finally {
      await h.stop();
    }
  });

  test('WebSocket enforces token auth, sends runtime.status, and rejects embedded frames (FRM-004)', async () => {
    const h = createLocalRuntimeServer({ portOverride: 0 });
    try {
      const unauth = await fetch(`http://127.0.0.1:${h.port}/api/v1/ws`);
      expect(unauth.status).toBe(401);

      const ws = new WebSocket(`ws://127.0.0.1:${h.port}/api/v1/ws?token=${h.pairingToken}`);
      const messages: any[] = [];
      await new Promise<void>((resolve, reject) => {
        ws.onmessage = (evt) => {
          const parsed = JSON.parse(String(evt.data));
          messages.push(parsed);
          if (messages.length === 1) {
            ws.send(
              JSON.stringify({
                contractVersion: CONTRACT_VERSION,
                type: 'ping',
                correlationId: 'ws-1',
                sentAtUtc: new Date().toISOString(),
                payload: {},
              })
            );
          } else if (messages.length === 2) {
            ws.send(
              JSON.stringify({
                contractVersion: CONTRACT_VERSION,
                type: 'event.fake',
                correlationId: 'ws-2',
                sentAtUtc: new Date().toISOString(),
                payload: { imageBase64: 'AAAA' },
              })
            );
          } else if (messages.length === 3) {
            resolve();
          }
        };
        ws.onerror = () => reject(new Error('WebSocket error'));
      });
      ws.close();

      expect(messages[0].type).toBe('runtime.status');
      expect(messages[1].type).toBe('pong');
      expect(messages[2].type).toBe('error');
      expect(messages[2].payload.code).toBe('SCHEMA_VALIDATION_FAILED');
    } finally {
      await h.stop();
    }
  });
});

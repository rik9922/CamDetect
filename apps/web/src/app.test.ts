import { describe, expect, test } from 'bun:test';
import { createWebShellServer } from './server';

describe('@uvi/web (P17 Camera Studio — Release Candidate with Privacy Centre)', () => {
  test('serves allowlisted HTML, CSS, JS, and synthetic MP4 replay fixture with traversal protection', async () => {
    const srv = createWebShellServer(0);
    try {
      const htmlRes = await fetch(`http://127.0.0.1:${srv.port}/`);
      expect(htmlRes.status).toBe(200);
      expect(htmlRes.headers.get('content-type')).toContain('text/html');
      const html = await htmlRes.text();

      // Privacy, preflight & P05 profile/backpressure controls
      expect(html).toContain('Raw Video Not Saved by Default');
      expect(html).toContain('Camera Access Requires Your Explicit Action');
      expect(html).toContain('Runtime Offline');
      expect(html).toContain('Stop All');
      expect(html).toContain('Load Test Replay Clip');
      expect(html).toContain('IDLE · Camera Off');
      expect(html).toContain('id="profileSelect"');
      expect(html).toContain('Switch to Low Resource');
      expect(html).toContain('OVERLOADED — Reduced Processing');
      expect(html).toContain('Queue Depth');
      expect(html).toContain('Dropped Frames');
      expect(html).toContain('p50 / p95 Latency');
      expect(html).toContain('id="detectionOverlay"');
      expect(html).toContain('id="togglePersonOverlay"');
      expect(html).toContain('id="toggleObjectOverlay"');
      expect(html).toContain('id="toggleTrajectoryOverlay"');
      expect(html).toContain('Track Trajectories');
      expect(html).toContain('id="toggleHandOverlay"');
      expect(html).toContain('Hand Landmarks');
      expect(html).toContain('id="togglePoseOverlay"');
      expect(html).toContain('Body Pose');
      expect(html).toContain('id="toggleZoneOverlay"');
      expect(html).toContain('Configured Zones');
      expect(html).toContain('id="toggleProximityOverlay"');
      expect(html).toContain('Hand-Object Proximity');
      expect(html).toContain('id="confidenceSlider"');
      expect(html).toContain('Model Unavailable');
      expect(html).toContain('zero fabricated detections');
      expect(html).toContain('id="eventsPanel"');
      expect(html).toContain('id="eventStateFilter"');
      expect(html).toContain('id="eventCategoryFilter"');
      expect(html).toContain('id="eventSearchInput"');
      expect(html).toContain('id="eventsList"');
      expect(html).toContain('id="eventDetailPanel"');
      expect(html).toContain('No confirmed events yet');
      expect(html).toContain('id="aiCompanionPanel"');
      expect(html).toContain('id="aiStatusPill"');
      expect(html).toContain('id="aiQuestionInput"');
      expect(html).toContain('id="aiTokenInput"');
      expect(html).toContain('id="aiAskBtn"');
      expect(html).toContain('id="aiResponseBox"');
      expect(html).toContain('AI interpretation only');
      expect(html).toContain('id="experiencesPanel"');
      expect(html).toContain('id="experiencesList"');
      expect(html).toContain('id="automationsPanel"');
      expect(html).toContain('id="automationsList"');
      expect(html).toContain('id="executionsList"');
      expect(html).toContain('Safe local actions only');
      expect(html).toContain('id="analyticsPanel"');
      expect(html).toContain('id="analyticsSamplePill"');
      expect(html).toContain('id="analyticsConfirmed"');
      expect(html).toContain('id="analyticsCoverage"');
      expect(html).toContain('id="analyticsBreakdownList"');
      expect(html).toContain('No validated analytics data yet');
      expect(html).toContain('id="multiCameraPanel"');
      expect(html).toContain('id="multiCamStatusPill"');
      expect(html).toContain('id="rtspStatusPill"');
      expect(html).toContain('id="multiCamSlotsList"');
      expect(html).toContain('Cross-camera identity re-ID is permanently disabled');
      expect(html).toContain('id="privacyPanel"');
      expect(html).toContain('id="privacyStoragePill"');
      expect(html).toContain('id="privacyPolicyText"');
      expect(html).toContain('id="applyRetentionBtn"');
      expect(html).toContain('id="deleteEventsBtn"');
      expect(html).toContain('id="wipeAllBtn"');

      // Never fake LIVE on initial load or include prohibited copy
      expect(html).not.toMatch(/>\s*LIVE\s*</);
      expect(html).not.toMatch(/Welcome Back|Prank Mode|emotion detection|face recognition|99% accuracy/i);

      const cssRes = await fetch(`http://127.0.0.1:${srv.port}/styles.css`);
      expect(cssRes.status).toBe(200);
      expect(cssRes.headers.get('content-type')).toContain('text/css');
      const css = await cssRes.text();
      expect(css).toContain('#147D73');
      expect(css).toContain('#15231F');
      expect(css).toContain('#F4F6F2');

      const jsRes = await fetch(`http://127.0.0.1:${srv.port}/studio.js`);
      expect(jsRes.status).toBe(200);
      expect(jsRes.headers.get('content-type')).toContain('javascript');
      const js = await jsRes.text();
      expect(js).toContain('REPLAY · Not LIVE');
      expect(js).toContain('OVERLOADED · Reduced Processing');
      expect(js).toContain('HIGH_DETAIL_MAX_P95_MS');
      expect(js).toContain('renderDetections');
      expect(js).toContain('renderTracks');
      expect(js).toContain('renderHands');
      expect(js).toContain('renderPose');
      expect(js).toContain('renderZones');
      expect(js).toContain('renderProximities');
      expect(js).toContain('refreshEvents');
      expect(js).toContain('selectEventDetail');
      expect(js).toContain('AI_STATUS_URL');
      expect(js).toContain('AI_ASK_URL');
      expect(js).toContain('askAiCompanion');
      expect(js).toContain('refreshExperiencesAndAutomations');
      expect(js).toContain('refreshAnalytics');
      expect(js).toContain('refreshMultiCamera');
      expect(js).toContain('refreshPrivacyPolicy');
      expect(js).toContain('runPrivacyAction');
      expect(js).toContain('Observed facts');
      expect(js).toContain('Uncertainty');
      expect(js).toContain('2D only');
      expect(js).toContain('non-medical');
      expect(js).toContain('data-layer="detection"');
      expect(js).toContain('visibilitychange');
      expect(js).toContain('beforeunload');

      const mp4Res = await fetch(`http://127.0.0.1:${srv.port}/fixtures/synthetic_test_clip.mp4`);
      expect(mp4Res.status).toBe(200);
      expect(mp4Res.headers.get('content-type')).toBe('video/mp4');
      const buf = await mp4Res.arrayBuffer();
      expect(buf.byteLength).toBeGreaterThan(10_000);

      // Path traversal & non-allowlisted paths must 404
      for (const bad of ['/../server.ts', '/fixtures/../server.ts', '/package.json', '/secret']) {
        const res = await fetch(`http://127.0.0.1:${srv.port}${bad}`);
        expect(res.status).toBe(404);
      }
    } finally {
      srv.stop(true);
    }
  });
});

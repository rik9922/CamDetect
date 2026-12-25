import { describe, expect, test } from 'bun:test';
import { MultiCameraCoordinator, RtspCameraAdapter, sanitizeRtspEndpoint } from './index';

describe('@uvi/camera-interfaces (P16 phase-gated RTSP & multi-camera isolation)', () => {
  test('sanitizes RTSP/RTSPS endpoints and strips credentials including passwords with @ (CAM-005)', () => {
    const withCreds = sanitizeRtspEndpoint('rtsp://admin:p@ss123@192.168.1.50:554/stream1?ch=1');
    expect(withCreds.ok).toBe(true);
    if (withCreds.ok) {
      expect(withCreds.hasCredentials).toBe(true);
      expect(withCreds.redactedEndpoint).toBe('rtsp://[REDACTED]@192.168.1.50:554/stream1?ch=1');
      expect(withCreds.redactedEndpoint).not.toContain('p@ss123');
      expect(withCreds.redactedEndpoint).not.toContain('admin');
    }

    const rtsps = sanitizeRtspEndpoint('rtsps://cam.local/live');
    expect(rtsps.ok).toBe(true);
    if (rtsps.ok) {
      expect(rtsps.hasCredentials).toBe(false);
      expect(rtsps.port).toBe(322);
      expect(rtsps.redactedEndpoint).toBe('rtsps://cam.local/live');
    }

    expect(sanitizeRtspEndpoint('http://192.168.1.10/mjpeg').ok).toBe(false);
    expect(sanitizeRtspEndpoint('rtsp://192.168.1.10/live\r\nX-Inject: 1').ok).toBe(false);
    expect(sanitizeRtspEndpoint('not a url').ok).toBe(false);
  });

  test('RtspCameraAdapter stays phase-gated by default and never fakes LIVE (CAM-005)', async () => {
    const gated = new RtspCameraAdapter({
      id: 'rtsp-1',
      label: 'Lobby Cam',
      endpoint: 'rtsp://user:secret@192.168.1.10/stream',
    });
    expect(gated.redactedEndpoint).toBe('rtsp://[REDACTED]@192.168.1.10/stream');
    expect(await gated.enumerateDevices()).toEqual([]);
    await expect(gated.start()).rejects.toThrow(/RTSP_PHASE_GATED/);
    expect(gated.getState()).toBe('ERROR');

    const noLic = new RtspCameraAdapter({
      id: 'rtsp-2',
      label: 'Hall Cam',
      endpoint: 'rtsp://192.168.1.11/stream',
      enabled: true,
      licenseAcknowledged: false,
    });
    await expect(noLic.start()).rejects.toThrow(/RTSP_LICENSE_REQUIRED/);

    const enabledNoDecoder = new RtspCameraAdapter({
      id: 'rtsp-3',
      label: 'Desk Cam',
      endpoint: 'rtsp://192.168.1.12/stream',
      enabled: true,
      licenseAcknowledged: true,
    });
    expect((await enabledNoDecoder.enumerateDevices()).length).toBe(1);
    await expect(enabledNoDecoder.start()).rejects.toThrow(/RTSP_DECODE_UNAVAILABLE/);
    expect(enabledNoDecoder.getNegotiatedTrack()).toBeNull();
  });

  test('MultiCameraCoordinator enforces default single-camera gate, max limit & zero cross-camera re-ID (CAM-006)', () => {
    const single = new MultiCameraCoordinator();
    expect(single.getSnapshot().crossCameraReIdEnabled).toBe(false);
    single.registerSession({ sessionId: 's1', sourceId: 'cam-1', adapterType: 'browser', state: 'LIVE' });
    expect(() =>
      single.registerSession({ sessionId: 's2', sourceId: 'cam-2', adapterType: 'usb', state: 'LIVE' })
    ).toThrow(/MULTI_CAM_GATED/);
    expect(single.stopAll()).toBe(1);

    const multi = new MultiCameraCoordinator({ multiCameraEnabled: true, maxConcurrentCameras: 2 });
    const a = multi.registerSession({ sessionId: 'sa', sourceId: 'cam-a', adapterType: 'browser', state: 'LIVE' });
    const b = multi.registerSession({ sessionId: 'sb', sourceId: 'cam-b', adapterType: 'usb', state: 'LIVE' });
    expect(a.crossCameraLinkingAllowed).toBe(false);
    expect(b.crossCameraLinkingAllowed).toBe(false);
    expect(() =>
      multi.registerSession({ sessionId: 'sc', sourceId: 'cam-c', adapterType: 'replay', state: 'LIVE' })
    ).toThrow(/LIMIT_REACHED/);
    expect(multi.updateSessionState('sa', 'STOPPED')?.state).toBe('STOPPED');
    expect(multi.getSnapshot().activeCount).toBe(1);
    multi.registerSession({ sessionId: 'sc', sourceId: 'cam-c', adapterType: 'replay', state: 'LIVE' });
    expect(multi.getSnapshot().activeCount).toBe(2);

    // P16 hardening: stopSource removes deleted camera slots and syncSessionState handles unknown sessions
    expect(multi.stopSource('cam-b')).toBe(1);
    expect(multi.getSnapshot().activeCount).toBe(1);
    const synced = multi.syncSessionState({
      sessionId: 'sd',
      sourceId: 'cam-d',
      adapterType: 'browser',
      state: 'LIVE',
    });
    expect(synced?.state).toBe('LIVE');
    expect(multi.getSnapshot().activeCount).toBe(2);
    expect(multi.syncSessionState({ sessionId: 'sd', sourceId: 'cam-d', adapterType: 'browser', state: 'STOPPED' })?.state).toBe('STOPPED');
    expect(multi.getSnapshot().activeCount).toBe(1);
  });
});

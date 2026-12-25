import { describe, expect, test } from 'bun:test';
import {
  BrowserCameraAdapter,
  DEFAULT_SYNTHETIC_REPLAY_CLIP,
  TestVideoAdapter,
  toContractSessionState,
  type BrowserCameraEnv,
  type MediaDeviceInfoLike,
  type MediaStreamLike,
  type MediaTrackLike,
  type MediaTrackSettingsLike,
} from './index';

function makeFakeTrack(opts: {
  id: string;
  label?: string;
  settings?: MediaTrackSettingsLike;
}) {
  let stopped = false;
  let endedCb: (() => void) | null = null;
  const track: MediaTrackLike & { isStopped: () => boolean; fireEnded: () => void } = {
    id: opts.id,
    kind: 'video',
    label: opts.label ?? 'Fake Camera',
    get readyState() {
      return stopped ? 'ended' : 'live';
    },
    stop() {
      stopped = true;
    },
    getSettings() {
      return opts.settings ?? { deviceId: opts.id, width: 1280, height: 720, frameRate: 30, aspectRatio: 16 / 9 };
    },
    addEventListener(type, listener) {
      if (type === 'ended') endedCb = listener;
    },
    removeEventListener(type, listener) {
      if (type === 'ended' && endedCb === listener) endedCb = null;
    },
    isStopped: () => stopped,
    fireEnded: () => endedCb?.(),
  };
  return track;
}

function makeFakeStream(tracks: MediaTrackLike[]): MediaStreamLike {
  return {
    getTracks: () => tracks,
    getVideoTracks: () => tracks.filter((t) => t.kind === 'video'),
  };
}

function makeFakeEnv(opts: {
  isSecureContext?: boolean;
  getUserMedia?: (constraints: Record<string, unknown>) => Promise<MediaStreamLike>;
  devices?: MediaDeviceInfoLike[];
}) {
  let deviceChangeCb: (() => void) | null = null;
  const env: BrowserCameraEnv & { fireDeviceChange: () => void; hasListener: () => boolean } = {
    isSecureContext: opts.isSecureContext ?? true,
    mediaDevices: {
      getUserMedia: opts.getUserMedia,
      enumerateDevices: async () => opts.devices ?? [],
      addEventListener(type, listener) {
        if (type === 'devicechange') deviceChangeCb = listener;
      },
      removeEventListener(type, listener) {
        if (type === 'devicechange' && deviceChangeCb === listener) deviceChangeCb = null;
      },
    },
    fireDeviceChange: () => deviceChangeCb?.(),
    hasListener: () => deviceChangeCb !== null,
  };
  return env;
}

describe('@uvi/camera-interfaces (P04 adapters)', () => {
  test('starts live camera, reads real settings, transitions REQUESTING_PERMISSION -> LIVE, and releases tracks on stop', async () => {
    const track = makeFakeTrack({ id: 't1', label: 'FaceTime HD', settings: { deviceId: 'cam-1', width: 1280, height: 720, frameRate: 30, aspectRatio: 1.777 } });
    const env = makeFakeEnv({
      getUserMedia: async () => makeFakeStream([track]),
    });
    const adapter = new BrowserCameraAdapter(env);
    const states: string[] = [];
    adapter.onStateChange((e) => states.push(e.state));

    const info = await adapter.start({ deviceId: 'cam-1', width: 1280, height: 720, frameRate: 30 });
    expect(info.width).toBe(1280);
    expect(info.height).toBe(720);
    expect(info.frameRate).toBe(30);
    expect(info.isSimulatedReplay).toBe(false);
    expect(info.fallbackUsed).toBe(false);
    expect(states).toEqual(['REQUESTING_PERMISSION', 'LIVE']);
    expect(toContractSessionState(adapter.getState())).toBe('LIVE');

    adapter.stop('USER_STOP');
    expect(track.isStopped()).toBe(true);
    expect(adapter.getState()).toBe('STOPPED');
    expect(adapter.getActiveStream()).toBeNull();
    adapter.dispose();
    expect(env.hasListener()).toBe(false);
  });

  test('handles insecure context and unsupported getUserMedia honestly', async () => {
    const insecure = new BrowserCameraAdapter(makeFakeEnv({ isSecureContext: false }));
    await expect(insecure.start()).rejects.toThrow(/secure context/i);
    expect(insecure.getState()).toBe('INSECURE_CONTEXT');
    expect(toContractSessionState(insecure.getState())).toBe('ERROR');
    insecure.dispose();

    const unsupported = new BrowserCameraAdapter({ isSecureContext: true, mediaDevices: null });
    await expect(unsupported.start()).rejects.toThrow(/getUserMedia/i);
    expect(unsupported.getState()).toBe('UNSUPPORTED');
    unsupported.dispose();
  });

  test('maps permission denied, device lost, busy, and OverconstrainedError single fallback', async () => {
    const mkErr = (name: string) => Object.assign(new Error(name), { name });

    const denied = new BrowserCameraAdapter(makeFakeEnv({ getUserMedia: async () => { throw mkErr('NotAllowedError'); } }));
    await expect(denied.start()).rejects.toThrow('NotAllowedError');
    expect(denied.getState()).toBe('PERMISSION_DENIED');
    denied.dispose();

    const missing = new BrowserCameraAdapter(makeFakeEnv({ getUserMedia: async () => { throw mkErr('NotFoundError'); } }));
    await expect(missing.start()).rejects.toThrow('NotFoundError');
    expect(missing.getState()).toBe('DEVICE_LOST');
    missing.dispose();

    const busy = new BrowserCameraAdapter(makeFakeEnv({ getUserMedia: async () => { throw mkErr('NotReadableError'); } }));
    await expect(busy.start()).rejects.toThrow('NotReadableError');
    expect(busy.getState()).toBe('BUSY');
    busy.dispose();

    // OverconstrainedError triggers exactly one fallback retry with { video: true, audio: false }
    let calls = 0;
    const seenConstraints: Record<string, unknown>[] = [];
    const fallbackTrack = makeFakeTrack({ id: 'fb', settings: { deviceId: 'cam-fb', width: 640, height: 480, frameRate: 30 } });
    const overconstrained = new BrowserCameraAdapter(
      makeFakeEnv({
        getUserMedia: async (c) => {
          calls += 1;
          seenConstraints.push(c);
          if (calls === 1) throw mkErr('OverconstrainedError');
          return makeFakeStream([fallbackTrack]);
        },
      })
    );
    const res = await overconstrained.start({ width: 3840, height: 2160, frameRate: 120 });
    expect(calls).toBe(2);
    expect(seenConstraints[1]).toEqual({ video: true, audio: false });
    expect(res.fallbackUsed).toBe(true);
    expect(res.width).toBe(640);
    overconstrained.dispose();
    expect(fallbackTrack.isStopped()).toBe(true);
  });

  test('switchDevice stops prior tracks first, reconnect retries last options, ended & visibility release tracks', async () => {
    const t1 = makeFakeTrack({ id: 't1', settings: { deviceId: 'cam-1', width: 1280, height: 720, frameRate: 30 } });
    const t2 = makeFakeTrack({ id: 't2', settings: { deviceId: 'cam-2', width: 640, height: 480, frameRate: 15 } });
    const t3 = makeFakeTrack({ id: 't3', settings: { deviceId: 'cam-2', width: 640, height: 480, frameRate: 15 } });
    const tracks = [t1, t2, t3];
    let i = 0;
    const env = makeFakeEnv({
      devices: [{ deviceId: 'cam-1', kind: 'videoinput', label: 'Cam 1' }],
      getUserMedia: async () => makeFakeStream([tracks[i++]!]),
    });

    const adapter = new BrowserCameraAdapter(env);
    await adapter.start({ deviceId: 'cam-1' });
    await adapter.switchDevice('cam-2');
    expect(t1.isStopped()).toBe(true);
    expect(adapter.getNegotiatedTrack()?.deviceId).toBe('cam-2');

    // Track ended transitions to DEVICE_LOST
    t2.fireEnded();
    expect(adapter.getState()).toBe('DEVICE_LOST');
    expect(t2.isStopped()).toBe(true);

    // Reconnect starts cam-2 again
    await adapter.reconnect();
    expect(adapter.getState()).toBe('LIVE');

    // Visibility hidden releases tracks
    adapter.handleVisibilityChange(true);
    expect(t3.isStopped()).toBe(true);
    expect(adapter.getState()).toBe('STOPPED');
    adapter.dispose();
  });

  test('devicechange notifies listeners and detects unplugged live device', async () => {
    let devices: MediaDeviceInfoLike[] = [{ deviceId: 'cam-usb', kind: 'videoinput', label: '' }];
    const track = makeFakeTrack({ id: 'tu', settings: { deviceId: 'cam-usb', width: 640, height: 480, frameRate: 30 } });
    const env = makeFakeEnv({
      devices,
      getUserMedia: async () => makeFakeStream([track]),
    });
    env.mediaDevices!.enumerateDevices = async () => devices;

    const adapter = new BrowserCameraAdapter(env);
    const listed = await adapter.enumerateDevices();
    expect(listed[0]!.label).toBe('Camera 1');

    let changedDevices = 0;
    adapter.onDevicesChange(() => { changedDevices += 1; });
    await adapter.start({ deviceId: 'cam-usb' });

    // Simulate unplug: only a different camera remains
    devices = [{ deviceId: 'cam-other', kind: 'videoinput', label: 'Other Cam' }];
    env.fireDeviceChange();
    await new Promise((r) => setTimeout(r, 15));

    expect(changedDevices).toBe(1);
    expect(adapter.getState()).toBe('DEVICE_LOST');
    expect(track.isStopped()).toBe(true);
    adapter.dispose();
  });

  test('TestVideoAdapter stays strictly REPLAY_ACTIVE and never reports LIVE', async () => {
    const replay = new TestVideoAdapter(DEFAULT_SYNTHETIC_REPLAY_CLIP);
    expect(replay.isSimulatedReplay).toBe(true);
    expect(replay.getState()).toBe('IDLE');

    const info = await replay.start();
    expect(info.isSimulatedReplay).toBe(true);
    expect(replay.getState()).toBe('REPLAY_ACTIVE');
    expect(toContractSessionState(replay.getState())).toBe('IDLE');
    expect(replay.nextFrameSequence()).toBe(1);
    expect(replay.nextFrameSequence()).toBe(2);

    replay.stop();
    expect(replay.getState()).toBe('STOPPED');
    expect(() => replay.nextFrameSequence()).toThrow();
    replay.dispose();
  });
});

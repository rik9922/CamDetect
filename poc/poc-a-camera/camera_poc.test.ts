import { describe, expect, test } from 'bun:test';
import { CameraSessionController } from './camera_controller';
import { createCameraPocServer } from './server';

function makeMockStream(width = 1280, height = 720, fps = 30) {
  let stopped = false;
  let endedCb: (() => void) | null = null;
  const track = {
    label: 'FaceTime HD Camera (Mock)',
    getSettings: () => ({ deviceId: 'cam-1', width, height, frameRate: fps }),
    stop: () => { stopped = true; },
    addEventListener: (evt: string, cb: () => void) => {
      if (evt === 'ended') endedCb = cb;
    },
  };
  return {
    stream: {
      getVideoTracks: () => [track],
      getTracks: () => [track],
    } as unknown as MediaStream,
    isStopped: () => stopped,
    triggerEnded: () => endedCb?.(),
  };
}

describe('POC A — CameraSessionController & Loopback Server', () => {
  test('transitions IDLE → LIVE → STOPPED and calls track.stop()', async () => {
    const ctrl = new CameraSessionController();
    const mock = makeMockStream();
    expect(ctrl.state).toBe('IDLE');
    await ctrl.start(async () => mock.stream);
    expect(ctrl.state).toBe('LIVE');
    expect(ctrl.stats.width).toBe(1280);
    expect(ctrl.stats.height).toBe(720);
    expect(ctrl.stats.fps).toBe(30);

    // Bounded queue drop-oldest backpressure check
    expect(ctrl.enqueueSampleFrame()).toBe(true);
    expect(ctrl.enqueueSampleFrame()).toBe(true);
    expect(ctrl.enqueueSampleFrame()).toBe(false);
    expect(ctrl.stats.droppedFrames).toBe(1);
    ctrl.finishSampleFrame();
    expect(ctrl.stats.sampledFrames).toBe(1);

    ctrl.stop();
    expect(ctrl.state).toBe('STOPPED');
    expect(mock.isStopped()).toBe(true);
  });

  test('handles NotAllowedError → PERMISSION_DENIED and track ended → DEVICE_LOST', async () => {
    const ctrl = new CameraSessionController();
    await ctrl.start(async () => {
      const e = new Error('Permission dismissed');
      e.name = 'NotAllowedError';
      throw e;
    });
    expect(ctrl.state).toBe('PERMISSION_DENIED');

    const mock = makeMockStream();
    await ctrl.start(async () => mock.stream);
    expect(ctrl.state).toBe('LIVE');
    mock.triggerEnded();
    expect(ctrl.state).toBe('DEVICE_LOST');
  });

  test('serves loopback health check & index.html without storing footage', async () => {
    const srv = createCameraPocServer(0);
    try {
      const health = await fetch(`http://127.0.0.1:${srv.port}/health`).then((r) => r.json());
      expect(health).toEqual({ status: 'ok', bind: '127.0.0.1', rawVideoSaved: false });
      const html = await fetch(`http://127.0.0.1:${srv.port}/`).then((r) => r.text());
      expect(html).toContain('POC A: Local Camera Spike');
      const traversal = await fetch(`http://127.0.0.1:${srv.port}/../server.ts`);
      expect(traversal.status).toBe(404);
    } finally {
      srv.stop(true);
    }
  });
});

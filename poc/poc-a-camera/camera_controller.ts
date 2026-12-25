export type CameraState =
  | 'IDLE'
  | 'REQUESTING_PERMISSION'
  | 'LIVE'
  | 'STOPPED'
  | 'PERMISSION_DENIED'
  | 'DEVICE_LOST'
  | 'ERROR';

export interface CameraStats {
  deviceId: string | null;
  label: string | null;
  width: number;
  height: number;
  fps: number | null;
  sampledFrames: number;
  droppedFrames: number;
  lastError: string | null;
}

export class CameraSessionController {
  public state: CameraState = 'IDLE';
  public stats: CameraStats = {
    deviceId: null,
    label: null,
    width: 0,
    height: 0,
    fps: null,
    sampledFrames: 0,
    droppedFrames: 0,
    lastError: null,
  };
  private stream: MediaStream | null = null;
  private maxQueue = 2;
  private queueDepth = 0;

  async start(
    getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream>,
    deviceId?: string
  ): Promise<CameraState> {
    this.stop();
    this.state = 'REQUESTING_PERMISSION';
    this.stats.lastError = null;
    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      };
      const stream = await getUserMedia(constraints);
      this.stream = stream;
      const track = stream.getVideoTracks()[0];
      if (!track) {
        this.state = 'ERROR';
        this.stats.lastError = 'No video track returned.';
        return this.state;
      }
      const settings = typeof track.getSettings === 'function' ? track.getSettings() : {};
      this.stats.deviceId = settings.deviceId ?? deviceId ?? null;
      this.stats.label = track.label || 'Local Camera';
      this.stats.width = settings.width ?? 0;
      this.stats.height = settings.height ?? 0;
      this.stats.fps = settings.frameRate ?? null;
      this.state = 'LIVE';

      if (typeof track.addEventListener === 'function') {
        track.addEventListener('ended', () => {
          if (this.state === 'LIVE') {
            this.state = 'DEVICE_LOST';
            this.stats.lastError = 'Camera track ended unexpectedly.';
          }
        });
      }
      return this.state;
    } catch (err: any) {
      const name = err?.name ?? 'Error';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        this.state = 'PERMISSION_DENIED';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        this.state = 'DEVICE_LOST';
      } else {
        this.state = 'ERROR';
      }
      this.stats.lastError = `${name}: ${err?.message ?? String(err)}`;
      return this.state;
    }
  }

  enqueueSampleFrame(): boolean {
    if (this.state !== 'LIVE') return false;
    if (this.queueDepth >= this.maxQueue) {
      this.stats.droppedFrames++;
      return false;
    }
    this.queueDepth++;
    return true;
  }

  finishSampleFrame(): void {
    if (this.queueDepth > 0) {
      this.queueDepth--;
      this.stats.sampledFrames++;
    }
  }

  stop(): CameraState {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.queueDepth = 0;
    this.state = this.state === 'IDLE' ? 'IDLE' : 'STOPPED';
    return this.state;
  }
}

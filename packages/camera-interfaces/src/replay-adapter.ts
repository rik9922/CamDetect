import type {
  CameraAdapter,
  CameraDeviceInfo,
  CameraDevicesListener,
  CameraLifecycleState,
  CameraStartOptions,
  CameraStateEvent,
  CameraStateListener,
  MediaStreamLike,
  NegotiatedTrackInfo,
} from './types';

export interface ReplayClipConfig {
  id: string;
  label: string;
  src: string;
  width: number;
  height: number;
  frameRate: number;
  durationSec?: number;
}

export const DEFAULT_SYNTHETIC_REPLAY_CLIP: ReplayClipConfig = {
  id: 'replay-synthetic',
  label: 'Synthetic Test Clip (Replay — not LIVE)',
  src: '/fixtures/synthetic_test_clip.mp4',
  width: 1280,
  height: 720,
  frameRate: 30,
  durationSec: 3,
};

/**
 * Deterministic test-video adapter for environments without a physical webcam.
 * Strictly marks every state as REPLAY_ACTIVE and isSimulatedReplay=true — never LIVE.
 */
export class TestVideoAdapter implements CameraAdapter {
  public readonly adapterType = 'replay' as const;
  public readonly isSimulatedReplay = true;

  private readonly clip: ReplayClipConfig;
  private state: CameraLifecycleState = 'IDLE';
  private negotiatedTrack: NegotiatedTrackInfo | null = null;
  private frameSeq = 0;
  private stateListeners = new Set<CameraStateListener>();
  private devicesListeners = new Set<CameraDevicesListener>();

  constructor(clip: ReplayClipConfig = DEFAULT_SYNTHETIC_REPLAY_CLIP) {
    this.clip = clip;
  }

  getState(): CameraLifecycleState {
    return this.state;
  }

  getClip(): ReplayClipConfig {
    return this.clip;
  }

  getFrameSequence(): number {
    return this.frameSeq;
  }

  nextFrameSequence(): number {
    if (this.state !== 'REPLAY_ACTIVE') {
      throw new Error('Cannot advance frame sequence while replay is not active.');
    }
    this.frameSeq += 1;
    return this.frameSeq;
  }

  getNegotiatedTrack(): NegotiatedTrackInfo | null {
    return this.negotiatedTrack;
  }

  getActiveStream(): MediaStreamLike | null {
    return null;
  }

  async enumerateDevices(): Promise<CameraDeviceInfo[]> {
    return [
      {
        deviceId: this.clip.id,
        label: this.clip.label,
        kind: 'videoinput',
        adapterType: 'replay',
        isSimulatedReplay: true,
      },
    ];
  }

  private transition(
    next: CameraLifecycleState,
    message: string,
    track: NegotiatedTrackInfo | null = this.negotiatedTrack
  ): void {
    const previousState = this.state;
    this.state = next;
    const evt: CameraStateEvent = {
      state: next,
      previousState,
      message,
      track,
      atUtc: new Date().toISOString(),
    };
    for (const listener of this.stateListeners) {
      listener(evt);
    }
  }

  async start(_options?: CameraStartOptions): Promise<NegotiatedTrackInfo> {
    this.frameSeq = 0;
    const negotiated: NegotiatedTrackInfo = {
      deviceId: this.clip.id,
      label: this.clip.label,
      width: this.clip.width,
      height: this.clip.height,
      frameRate: this.clip.frameRate,
      aspectRatio: Number((this.clip.width / this.clip.height).toFixed(4)),
      isSimulatedReplay: true,
      fallbackUsed: false,
    };
    this.negotiatedTrack = negotiated;
    this.transition('REPLAY_ACTIVE', 'Synthetic replay clip active (not a live camera).', negotiated);
    return negotiated;
  }

  async switchDevice(_deviceId: string, options?: Omit<CameraStartOptions, 'deviceId'>): Promise<NegotiatedTrackInfo> {
    return this.start(options);
  }

  async reconnect(): Promise<NegotiatedTrackInfo> {
    return this.start();
  }

  stop(reason = 'USER_STOP'): void {
    this.negotiatedTrack = null;
    this.transition('STOPPED', `Replay stopped (${reason}).`, null);
  }

  handleVisibilityChange(hidden: boolean): void {
    if (hidden && this.state === 'REPLAY_ACTIVE') {
      this.stop('PAGE_HIDDEN');
    }
  }

  onStateChange(listener: CameraStateListener): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  onDevicesChange(listener: CameraDevicesListener): () => void {
    this.devicesListeners.add(listener);
    return () => {
      this.devicesListeners.delete(listener);
    };
  }

  dispose(): void {
    this.negotiatedTrack = null;
    this.stateListeners.clear();
    this.devicesListeners.clear();
  }
}
